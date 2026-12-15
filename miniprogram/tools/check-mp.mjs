#!/usr/bin/env node
/**
 * 小程序静态自检（无需打开开发者工具）
 * ------------------------------------------------------------
 * 开发者工具的编译报错要人手动点，脚本化检查能在提交前拦住大部分低级错：
 *   A. app.json 声明的每个页面都有 .js/.json/.wxml/.wxss 四件套，JSON 可解析
 *   B. 每个 .js 语法合法（node --check），WXSS 大括号配对
 *   C. WXML 标签闭合正确（初学者最容易漏 </view>）
 *   D. WXML 里 bind 与 catch 类事件绑定的方法，页面或组件里真的有定义
 *   E. usingComponents 与 tabBar 图标、快照引用的本地图，文件真实存在
 *   F. 主包体积（微信要求单包 ≤ 2MB）
 *
 * 用法：node tools/check-mp.mjs
 * 退出码 0 = 全部通过；1 = 有问题（逐条打印文件与行号）
 */

import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { dirname, resolve, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');

const problems = [];
const notes = [];

const rel = (p) => relative(ROOT, p).replace(/\\/g, '/');
const note = (msg) => notes.push(msg);
const fail = (file, msg) => problems.push(`${rel(file)}: ${msg}`);

const read = (p) => readFileSync(p, 'utf8');

/** A. 页面四件套 + JSON 可解析 */
function checkPages() {
  const appPath = join(ROOT, 'app.json');
  let app;
  try {
    app = JSON.parse(read(appPath));
  } catch (e) {
    fail(appPath, 'JSON 解析失败：' + e.message);
    return null;
  }

  (app.pages || []).forEach((page) => {
    ['js', 'json', 'wxml', 'wxss'].forEach((ext) => {
      const file = join(ROOT, page + '.' + ext);
      if (!existsSync(file)) fail(file, `页面缺文件（app.json 声明了 ${page}）`);
    });
    const jsonFile = join(ROOT, page + '.json');
    if (existsSync(jsonFile)) {
      try {
        JSON.parse(read(jsonFile));
      } catch (e) {
        fail(jsonFile, 'JSON 解析失败：' + e.message);
      }
    }
  });

  // tabBar 图标
  const tab = (app.tabBar && app.tabBar.list) || [];
  tab.forEach((t) => {
    [t.iconPath, t.selectedIconPath].filter(Boolean).forEach((icon) => {
      const file = join(ROOT, icon);
      if (!existsSync(file)) fail(file, 'tabBar 图标不存在');
    });
  });
  note(`页面 ${(app.pages || []).length} 个，tabBar ${tab.length} 项`);

  return app;
}

/** B. JS 语法 + WXSS 括号 */
function walk(dir, out = []) {
  readdirSync(dir).forEach((name) => {
    if (name === 'node_modules' || name.startsWith('.')) return;
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else out.push(full);
  });
  return out;
}

function checkSyntax(files) {
  files
    .filter((f) => f.endsWith('.js'))
    .forEach((file) => {
      try {
        execFileSync(process.execPath, ['--check', file], { stdio: 'pipe' });
      } catch (e) {
        const msg = (e.stderr || '').toString().split('\n').filter(Boolean).slice(0, 3).join(' ');
        fail(file, '语法错误：' + msg);
      }
    });

  files
    .filter((f) => f.endsWith('.wxss'))
    .forEach((file) => {
      const code = read(file).replace(/\/\*[\s\S]*?\*\//g, '');
      const open = (code.match(/{/g) || []).length;
      const close = (code.match(/}/g) || []).length;
      if (open !== close) fail(file, `大括号不配对（{ ${open} 个，} ${close} 个）`);
    });
}

/** C. WXML 标签闭合 */
const VOID_TAGS = new Set(['image', 'input', 'icon', 'progress', 'switch', 'slider', 'import', 'include', 'wxs']);

function checkWxml(file) {
  const code = read(file).replace(/<!--[\s\S]*?-->/g, '');
  const tagRe = /<(\/?)([a-zA-Z][\w-]*)([^>]*?)(\/?)>/g;
  const stack = [];
  let m;

  while ((m = tagRe.exec(code))) {
    const closing = m[1] === '/';
    const tag = m[2];
    const selfClose = m[4] === '/';

    if (closing) {
      const top = stack.pop();
      if (!top || top.tag !== tag) {
        fail(file, `标签闭合不匹配：</${tag}> 对应的是 <${top ? top.tag : '无'}>`);
        return;
      }
      continue;
    }
    if (selfClose || VOID_TAGS.has(tag)) continue;
    stack.push({ tag });
  }

  if (stack.length) {
    fail(file, '存在未闭合标签：' + stack.map((s) => '<' + s.tag + '>').join(' '));
  }
}

/** D. 事件绑定 → 方法定义 */
function checkHandlers(file) {
  const wxml = read(file);
  const jsFile = file.replace(/\.wxml$/, '.js');
  if (!existsSync(jsFile)) return;
  const js = read(jsFile);

  const re = /(?:bind|catch):?([a-zA-Z]+)\s*=\s*"([^"{}]+)"/g;
  let m;
  const seen = new Set();
  while ((m = re.exec(wxml))) {
    const handler = m[2].trim();
    if (!handler || seen.has(handler)) continue;
    seen.add(handler);
    // 方法定义形如 `handler(` 或 `handler:` 或 `handler =`
    const defined = new RegExp(`(^|[\\s,{])${handler}\\s*[(:]`, 'm').test(js);
    if (!defined) fail(jsFile, `WXML 绑定了 ${handler}，但页面里没有这个方法`);
  }
}

/** E. usingComponents 与快照图片 */
function checkComponents(files, app) {
  files
    .filter((f) => f.endsWith('.json'))
    .forEach((file) => {
      let json;
      try {
        json = JSON.parse(read(file));
      } catch (e) {
        return; // 已在别处报过
      }
      const using = json.usingComponents || {};
      Object.keys(using).forEach((name) => {
        const raw = String(using[name]);
        const target = raw.startsWith('/') ? join(ROOT, raw.slice(1)) : resolve(dirname(file), raw);
        if (!existsSync(target + '.wxml')) {
          fail(file, `usingComponents.${name} 指向的组件不存在：${raw}`);
        }
      });
    });

  const snapFile = join(ROOT, 'data/snapshot.js');
  if (existsSync(snapFile)) {
    const code = read(snapFile);
    const re = /"(\/assets\/[^"]+)"/g;
    let m;
    const missing = new Set();
    while ((m = re.exec(code))) {
      const p = join(ROOT, m[1].slice(1));
      if (!existsSync(p)) missing.add(m[1]);
    }
    if (missing.size) fail(snapFile, '引用了不存在的本地图片：' + [...missing].join(', '));
  }
}

/** F. 包体积（排除开发者工具忽略的目录） */
function checkSize() {
  const ignore = ['tools', '.workbuddy', 'node_modules'];
  let bytes = 0;
  walk(ROOT).forEach((f) => {
    const r = rel(f);
    if (ignore.some((d) => r.startsWith(d + '/') || r.includes('/' + d + '/'))) return;
    bytes += statSync(f).size;
  });
  const mb = bytes / 1024 / 1024;
  note(`主包约 ${mb.toFixed(2)} MB（上限 2 MB）`);
  if (mb > 2) fail(ROOT, `主包体积 ${mb.toFixed(2)} MB 超过微信 2 MB 限制`);
}

/** 主流程 */
const app = checkPages();
const files = walk(ROOT);

checkSyntax(files);
files.filter((f) => f.endsWith('.wxml')).forEach((f) => {
  checkWxml(f);
  checkHandlers(f);
});
checkComponents(files, app);
checkSize();

console.log('—— 自检结果 ——');
notes.forEach((n) => console.log('  · ' + n));
if (problems.length) {
  console.log('');
  problems.forEach((p) => console.log('  ✗ ' + p));
  console.log(`\n共 ${problems.length} 处问题`);
  process.exit(1);
}
console.log('  ✓ 全部通过');

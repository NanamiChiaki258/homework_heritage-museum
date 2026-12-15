#!/usr/bin/env node
/**
 * 给项目内所有 AIGC 图片统一追加右下角「AI 生成」角标（可重复运行）
 *
 * 覆盖范围（4 类来源 / 5 个目录，共 64 张）：
 *   server/uploads/covers/*.webp       封面 1200×800
 *   server/uploads/gallery/*.webp      图集第 2/3 张（1000×1000 / 1000×667）
 *   server/uploads/_raw/*.png          生成原图（不进提交包，仅本地留档）
 *   miniprogram/assets/covers/*.jpg    小程序随包封面（派生）
 *   miniprogram/assets/gallery/*.jpg   小程序随包图集（派生）
 * 不处理：miniprogram/assets/tabbar/*.png（项目内自绘图标，非 AI 生成）
 * 以及 docs/** 下的代码截图与页面截图（非 AI 生成）。
 *
 * 角标规格（全部按短边 s = min(w, h) 等比计算，保证 7 种画幅观感一致）：
 *   胶囊宽 W = 0.268s，高 H = 0.098s，圆角 r = 0.022s，描边 0.0018s
 *   距右边 / 下边 m = 0.006s；字号 0.047s；星标 0.040s
 *   深色底 #211912（96% 不透明）+ 暖白字 #fff8ec + 金色四角星 #f0c987
 *   位于右下角，尺寸足以完整覆盖生成引擎自带的旧水印，不留重影
 *
 * 用法（在 server/ 目录下）：
 *   node scripts/watermark-ai.js            # 处理尚未标识的图片并写清单
 *   node scripts/watermark-ai.js --force    # 强制重新标识（覆盖已处理文件）
 *   node scripts/watermark-ai.js --verify   # 只校验：清单哈希与现文件一致、无遗漏
 */
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const sharp = require('sharp');

const ROOT = path.resolve(__dirname, '..', '..');
const BACKUP_DIR = path.join(ROOT, '.tmp-wm', 'backup');
const MANIFEST = path.join(ROOT, 'server', 'docs', 'watermark-manifest.json');

const GROUPS = [
  { dir: 'server/uploads/covers', ext: '.webp', kind: 'cover' },
  { dir: 'server/uploads/gallery', ext: '.webp', kind: 'gallery' },
  { dir: 'server/uploads/_raw', ext: '.png', kind: 'raw' },
  { dir: 'miniprogram/assets/covers', ext: '.jpg', kind: 'mp-cover' },
  { dir: 'miniprogram/assets/gallery', ext: '.jpg', kind: 'mp-gallery' },
];

const args = new Set(process.argv.slice(2));
const FORCE = args.has('--force');
const VERIFY_ONLY = args.has('--verify');

function sha256(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function listTargets() {
  const out = [];
  for (const g of GROUPS) {
    const abs = path.join(ROOT, g.dir);
    if (!fs.existsSync(abs)) continue;
    const files = fs
      .readdirSync(abs)
      .filter((f) => path.extname(f).toLowerCase() === g.ext)
      .sort();
    for (const f of files) out.push(path.join(g.dir, f).replace(/\\/g, '/'));
  }
  return out;
}

/** 根据短边生成与尺寸匹配的统一角标 SVG */
function badgeSvg(w, h) {
  const s = Math.min(w, h);
  const m = Math.max(2, Math.round(s * 0.006));
  const H = Math.round(s * 0.098);
  const W = Math.round(s * 0.268);
  const r = Math.round(s * 0.022);
  const x = w - W - m;
  const y = h - H - m;
  const fsiz = Math.round(s * 0.047);
  const sw = Math.max(1, Math.round(s * 0.0018));
  const star = Math.round(s * 0.04);
  const gap = Math.round(s * 0.014);
  const ls = Math.round(s * 0.002);
  const textW = Math.round(fsiz * 3.39 + ls * 3);
  const contentW = star + gap + textW;
  const cx = x + W / 2;
  const cy = y + H / 2;
  const sx = cx - contentW / 2 + star / 2;
  const tx = cx - contentW / 2 + star + gap;
  const k = 0.16;
  const starPath = [
    `M ${sx} ${cy - star / 2}`,
    `L ${sx + star * k} ${cy - star * k}`,
    `L ${sx + star / 2} ${cy - star / 2}`,
    `L ${sx + star * (1 - k)} ${cy - star * k}`,
    `L ${sx + star} ${cy}`,
    `L ${sx + star * (1 - k)} ${cy + star * k}`,
    `L ${sx + star / 2} ${cy + star / 2}`,
    `L ${sx + star * k} ${cy + star * k}`,
    'Z',
  ].join(' ');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
  <rect x="${x}" y="${y}" width="${W}" height="${H}" rx="${r}" ry="${r}" fill="#211912" fill-opacity="0.96" stroke="#fff4e2" stroke-opacity="0.72" stroke-width="${sw}"/>
  <path d="${starPath}" fill="#f0c987"/>
  <text x="${tx}" y="${cy}" dominant-baseline="central" font-family="Microsoft YaHei, SimHei, sans-serif" font-weight="700" font-size="${fsiz}" letter-spacing="${ls}" fill="#fff8ec">AI 生成</text>
</svg>`;
}

function backup(rel) {
  const src = path.join(ROOT, rel);
  const dst = path.join(BACKUP_DIR, rel);
  if (fs.existsSync(dst)) return;
  fs.mkdirSync(path.dirname(dst), { recursive: true });
  fs.copyFileSync(src, dst);
}

async function watermark(rel) {
  const abs = path.join(ROOT, rel);
  const before = fs.readFileSync(abs);
  backup(rel);
  const meta = await sharp(before).metadata();
  const { width: w, height: h } = meta;
  const svg = Buffer.from(badgeSvg(w, h));
  const ext = path.extname(rel).toLowerCase();
  let pipe = sharp(before).composite([{ input: svg, top: 0, left: 0 }]);
  if (ext === '.webp') pipe = pipe.webp({ quality: 88, effort: 4 });
  else if (ext === '.png') pipe = pipe.png({ compressionLevel: 9 });
  else if (ext === '.jpg' || ext === '.jpeg') pipe = pipe.jpeg({ quality: 90 });
  const buf = await pipe.toBuffer();
  fs.writeFileSync(abs, buf);
  return {
    width: w,
    height: h,
    bytes: buf.length,
    sha256: sha256(buf),
    sha256Before: sha256(before),
  };
}

function loadManifest() {
  if (!fs.existsSync(MANIFEST)) return { version: 1, badge: {}, files: [] };
  return JSON.parse(fs.readFileSync(MANIFEST, 'utf8'));
}

async function main() {
  const targets = listTargets();
  if (!targets.length) {
    console.error('[watermark] 未找到图片');
    process.exit(1);
  }
  const old = loadManifest();
  const oldMap = new Map((old.files || []).map((f) => [f.path, f]));

  if (VERIFY_ONLY) {
    const manifest = loadManifest();
    const map = new Map((manifest.files || []).map((f) => [f.path, f]));
    const missing = [];
    const mismatch = [];
    for (const rel of targets) {
      const rec = map.get(rel);
      const abs = path.join(ROOT, rel);
      if (!rec) {
        missing.push(rel);
        continue;
      }
      if (!fs.existsSync(abs)) {
        mismatch.push(`${rel}（文件不存在）`);
        continue;
      }
      const cur = sha256(fs.readFileSync(abs));
      if (cur !== rec.sha256) mismatch.push(`${rel}（哈希不一致）`);
    }
    if (missing.length || mismatch.length) {
      console.error('[verify] 失败：未登记 ' + missing.length + ' 张，异常 ' + mismatch.length + ' 张');
      for (const x of missing.concat(mismatch)) console.error('  - ' + x);
      process.exit(1);
    }
    console.log(`[verify] 通过：${targets.length} 张已标识图片与清单哈希全部一致`);
    return;
  }

  let done = 0;
  let skipped = 0;
  const files = [];
  for (const rel of targets) {
    const abs = path.join(ROOT, rel);
    const curHash = sha256(fs.readFileSync(abs));
    const prev = oldMap.get(rel);
    if (!FORCE && prev && prev.sha256 === curHash) {
      files.push(prev);
      skipped++;
      continue;
    }
    const info = await watermark(rel);
    const rec = { path: rel, ...info, watermarkedAt: new Date().toISOString() };
    files.push(rec);
    done++;
    console.log(
      `[watermark] ${rel}  ${info.width}x${info.height}  ${(info.bytes / 1024).toFixed(1)}KB  ${info.sha256.slice(0, 16)}`
    );
  }

  const manifest = {
    version: 1,
    generator: 'server/scripts/watermark-ai.js',
    badge: {
      text: 'AI 生成',
      position: '右下角',
      widthRatio: 0.268,
      heightRatio: 0.098,
      radiusRatio: 0.022,
      marginRatio: 0.006,
      fontRatio: 0.047,
      fill: '#211912 (alpha 0.96)',
      textColor: '#fff8ec',
      starColor: '#f0c987',
      font: 'Microsoft YaHei Bold',
    },
    updatedAt: new Date().toISOString(),
    total: files.length,
    files,
  };
  // 幂等复跑（全部跳过）时不改写清单，避免仅时间戳变化造成工作区脏文件
  if (done > 0 || !fs.existsSync(MANIFEST)) {
    fs.mkdirSync(path.dirname(MANIFEST), { recursive: true });
    fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2) + '\n', 'utf8');
  }
  console.log(`[watermark] 完成：新标识 ${done} 张，已标识跳过 ${skipped} 张，共 ${files.length} 张；清单 ${path.relative(ROOT, MANIFEST)}`);
}

main().catch((e) => {
  console.error('[watermark] 失败：', e);
  process.exit(1);
});

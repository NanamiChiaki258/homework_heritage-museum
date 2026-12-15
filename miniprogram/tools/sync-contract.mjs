#!/usr/bin/env node
/**
 * 把 shared/endpoints.js（三端共用接口契约）镜像成小程序可用的 utils/contract.js
 * ------------------------------------------------------------
 * 为什么需要这一步：微信小程序的 require 只能解析 miniprogramRoot 以内的文件，
 * 无法在运行时引用工程外的 shared/。又不能手抄一份放在小程序里——那会随迭代漂移。
 *
 * 所以这里做「生成 + 校验」：业务定义逐字保留，只把 ESM 的导出语法换成 CommonJS，
 * 只有两行差异，可用 --check 在 CI 或提交前断言两边一致。
 *
 *   node tools/sync-contract.mjs          生成 / 覆盖 utils/contract.js
 *   node tools/sync-contract.mjs --check  只比对，不一致时退出码 1
 */

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const SRC = resolve(HERE, '../../shared/endpoints.js');
const DST = resolve(HERE, '../utils/contract.js');

const BANNER = `/**
 * 接口契约（小程序镜像）—— 生成文件，请勿手改
 * ------------------------------------------------------------
 * 来源：shared/endpoints.js（PC 管理端 / PC 门户 / 小程序 共用同一份定义）
 * 生成：node tools/sync-contract.mjs
 * 校验：node tools/sync-contract.mjs --check
 *
 * 与源文件仅两处差异：模块语法由 ESM 换成 CommonJS。
 * 端能力不同，使用范围也不同：小程序只用 auth / category / item / favorite，
 * 不调用 stats（管理端看板）与 upload（写操作留在管理端）。
 */

`;

function transform(code) {
  const body = code
    .replace(/^export function createApi/m, 'function createApi')
    .replace(/^export default createApi;?[ \t]*$/m, 'module.exports = { createApi };');
  if (body.indexOf('export ') >= 0) {
    throw new Error('源文件出现未预期的 export 语句，请更新 sync-contract.mjs 的转换规则');
  }
  return BANNER + body;
}

const expected = transform(readFileSync(SRC, 'utf8'));
const check = process.argv.includes('--check');

if (check) {
  const actual = existsSync(DST) ? readFileSync(DST, 'utf8') : '';
  if (actual !== expected) {
    console.error('契约不一致：utils/contract.js 与 shared/endpoints.js 不同步');
    console.error('修复：node tools/sync-contract.mjs');
    process.exit(1);
  }
  console.log('契约一致：utils/contract.js ≡ shared/endpoints.js（仅模块语法不同）');
} else {
  writeFileSync(DST, expected, 'utf8');
  const lines = expected.split('\n').length;
  console.log('已生成 utils/contract.js（' + lines + ' 行），来源 shared/endpoints.js');
}

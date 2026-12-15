#!/usr/bin/env node
/**
 * 导出离线快照 data/snapshot.js
 * ------------------------------------------------------------
 * 快照不是手写数据，而是「真实接口的只读缓存」，用于两种情况：
 *   1. 答辩现场没启后端 / 真机域名未备案 —— 仍可浏览，界面标注「离线示例」；
 *   2. 首屏先渲染骨架，避免白屏。
 *
 * 用法（后端需先启动）：
 *   node tools/export-snapshot.mjs
 *   node tools/export-snapshot.mjs --api http://localhost:3000/api
 *
 * 本地资源映射策略：优先沿用上一版快照里已记录的 cover / gallery[].local，
 * 保证 assets/ 里已打包的图不会因为重导而丢失；新增图片按
 *   /uploads/covers/x.webp  → /assets/covers/x.jpg
 *   /uploads/gallery/x.webp → /assets/gallery/x.jpg
 * 推断，文件不存在则留空（线上仍能用原图，离线时回落到底色）。
 */

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');
const DST = resolve(ROOT, 'data/snapshot.js');

const apiArgIndex = process.argv.indexOf('--api');
const API_BASE = apiArgIndex > -1 ? process.argv[apiArgIndex + 1] : 'http://localhost:3000/api';
const ASSET_ORIGIN = API_BASE.replace(/\/api\/?$/, '');

/** 读上一版快照的本地映射（只取需要的 id → cover/gallery.local） */
function readLocalMap() {
  const map = {};
  if (!existsSync(DST)) return map;
  try {
    const raw = readFileSync(DST, 'utf8');
    const body = raw.slice(raw.indexOf('const SNAPSHOT = ') + 'const SNAPSHOT = '.length);
    const json = body.slice(0, body.lastIndexOf('};') + 1);
    const prev = JSON.parse(json);
    (prev.items || []).forEach((it) => {
      map[it.id] = {
        cover: it.cover || '',
        gallery: (it.gallery || []).map((g) => ({ url: g.url || '', local: g.local || '' }))
      };
    });
  } catch (e) {
    console.warn('[snapshot] 上一版快照解析失败，改为按路径推断本地图：', e.message);
  }
  return map;
}

/** /uploads/covers/01-suxiu.webp → /assets/covers/01-suxiu.jpg */
function deriveLocal(url, kind) {
  const m = String(url || '').match(/\/uploads\/[^/]*\/([^/]+)\.(webp|png|jpe?g)$/i);
  if (!m) return '';
  const candidate = `/assets/${kind}/${m[1]}.jpg`;
  return existsSync(resolve(ROOT, candidate.replace(/^\//, ''))) ? candidate : '';
}

async function getJson(path) {
  const res = await fetch(ASSET_ORIGIN + path, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`${path} → HTTP ${res.status}`);
  const body = await res.json();
  if (!body || body.code !== 0) throw new Error(`${path} → 业务码 ${body && body.code}`);
  return body.data;
}

function pickDetail(detail, localMap) {
  const prev = localMap[detail.id] || { cover: '', gallery: [] };
  const prevByUrl = {};
  prev.gallery.forEach((g) => {
    if (g.url) prevByUrl[g.url] = g.local;
  });

  const cover = prev.cover || deriveLocal(detail.cover_url, 'covers');

  const gallery = (detail.images || []).map((img, i) => ({
    url: img.url,
    local: prevByUrl[img.url] || prev.gallery[i]?.local || deriveLocal(img.url, 'gallery'),
    caption: img.caption || ''
  }));
  if (!gallery.length && cover) {
    gallery.push({ url: detail.cover_url || '', local: cover, caption: detail.title });
  }

  return {
    id: detail.id,
    title: detail.title,
    summary: detail.summary || '',
    content: detail.content || '',
    category_id: detail.category_id,
    category_name: detail.category_name || '',
    region: detail.region || '',
    heritage_level: detail.heritage_level || '',
    inheritor: detail.inheritor || '',
    year: detail.year || '',
    view_count: detail.view_count,
    favorite_count: detail.favorite_count,
    cover_url: detail.cover_url || '',
    cover: cover,
    gallery: gallery,
    timeline: (detail.timeline || []).map((t) => ({
      yearLabel: t.yearLabel,
      title: t.title,
      description: t.description || ''
    })),
    // 快照不带视频文件：离线时详情页据此不渲染播放器
    video_url: '',
    updated_at: detail.updated_at
  };
}

async function main() {
  console.log('[snapshot] 源接口：' + API_BASE);

  const localMap = readLocalMap();
  const cats = await getJson('/api/categories?enabled=1');
  const page = await getJson('/api/items?status=1&pageSize=50&page=1');

  const items = [];
  for (const row of page.list || []) {
    // 详情页接口会累加浏览量，这里如实取最新值
    const detail = await getJson('/api/items/' + row.id);
    items.push(pickDetail(detail, localMap));
  }

  const generatedAt = new Date().toLocaleString('sv-SE').replace('T', ' ');
  const snapshot = {
    generatedAt: generatedAt,
    origin: 'GET /api/items?status=1&pageSize=50 + GET /api/items/:id + GET /api/categories?enabled=1',
    categories: cats.map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug || '',
      count: c.count || 0
    })),
    items: items
  };

  const header = `/**
 * 离线快照（只读缓存）
 * ------------------------------------------------------------
 * 小程序工程根必须自包含，无法在运行时访问 server/ 与 shared/，
 * 因此这里保存一份「由真实接口导出」的快照，字段与 GET /api/items/:id 一致，
 * 另外补三个本地字段：cover（本地封面）、gallery[].local（本地图集）、无 video 的降级。
 *
 * 用途有两条：
 *   1. 接口不可达时（答辩现场未启后端、真机域名未备案）仍能浏览，界面会标注「离线示例」；
 *   2. 首屏先用快照渲染骨架，避免白屏。
 *
 * 重新导出：node tools/export-snapshot.mjs（见该文件说明）。
 * 生成时间：${generatedAt}
 * 数据来源：${snapshot.origin}
 */

const SNAPSHOT = `;

  writeFileSync(DST, header + JSON.stringify(snapshot, null, 2) + ';\n\nmodule.exports = SNAPSHOT;\n', 'utf8');

  const bytes = Buffer.byteLength(readFileSync(DST, 'utf8'), 'utf8');
  console.log(`[snapshot] 已写入 ${items.length} 个项目 / ${snapshot.categories.length} 个门类，${(bytes / 1024).toFixed(1)} KB`);
}

main().catch((err) => {
  console.error('[snapshot] 导出失败：' + err.message);
  console.error('        请确认后端已启动：cd server && node app.js');
  process.exit(1);
});

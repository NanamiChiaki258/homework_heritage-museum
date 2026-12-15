/**
 * 素材后处理脚本：把 AIGC 生成的原始 PNG 统一转为项目所需规格
 * 输出规则（与考核要求一致：图片优先 WebP、命名可读、体积可控）：
 *   封面  1536x1024 → 1200x800 WebP q80  → uploads/covers/0X-name.webp
 *   细节  1024x1024 → 1000x1000 WebP q80 → uploads/gallery/0X-name-2.webp
 *   局部  由封面中心裁切 78% 放大 → 1000x667 WebP q78 → uploads/gallery/0X-name-3.webp
 * 用法：node scripts/build-assets.js
 */
const fs = require('fs');
const path = require('path');
const sharp = require('sharp');

const ROOT = path.join(__dirname, '..');
const RAW_DIR = path.join(ROOT, 'uploads', '_raw');
const COVER_DIR = path.join(ROOT, 'uploads', 'covers');
const GALLERY_DIR = path.join(ROOT, 'uploads', 'gallery');

fs.mkdirSync(COVER_DIR, { recursive: true });
fs.mkdirSync(GALLERY_DIR, { recursive: true });

// 命名映射：按关键词匹配（顺序敏感，「昆曲」需先于「绣」判断）
const MAP = [
  { key: ['苏绣', '绣绷'], slug: '01-suxiu' },
  { key: ['陶轮', '青花'], slug: '02-cizhi' },
  { key: ['昆曲'], slug: '03-kunqu' },
  { key: ['龙泉', '梅子青'], slug: '04-qingci' },
  { key: ['剪纸', '镂刻'], slug: '05-jianzhi' },
  { key: ['皮影', '灯幕'], slug: '06-piying' },
  { key: ['斗拱', '榫卯', '燕尾榫'], slug: '07-maosun' },
  { key: ['苗族银饰', '银冠', '錾刻'], slug: '08-yinshi' }
];

function matchSlug(filename) {
  for (const rule of MAP) {
    if (rule.key.some((k) => filename.includes(k))) return rule.slug;
  }
  return null;
}

async function main() {
  const files = fs.readdirSync(RAW_DIR).filter((f) => /\.(png|jpg|jpeg)$/i.test(f));
  if (!files.length) {
    console.log('[assets] _raw 目录无图片，跳过');
    return;
  }

  const report = [];
  for (const file of files) {
    const slug = matchSlug(file);
    if (!slug) {
      console.warn('[assets] 未匹配到命名规则：', file);
      continue;
    }
    const isDetail = file.includes('细节特写');
    const src = path.join(RAW_DIR, file);

    if (isDetail) {
      const out = path.join(GALLERY_DIR, `${slug}-2.webp`);
      const info = await sharp(src).resize(1000, 1000, { fit: 'cover' }).webp({ quality: 80 }).toFile(out);
      report.push({ out: path.relative(ROOT, out), kb: Math.round(info.size / 1024) });
    } else {
      const coverOut = path.join(COVER_DIR, `${slug}.webp`);
      const c = await sharp(src).resize(1200, 800, { fit: 'cover' }).webp({ quality: 80 }).toFile(coverOut);

      // 局部特写：中心裁切 78% 后放大回 1000x667，作为图集第三张
      const cropOut = path.join(GALLERY_DIR, `${slug}-3.webp`);
      const meta = await sharp(src).metadata();
      const cw = Math.round(meta.width * 0.78);
      const ch = Math.round(meta.height * 0.78);
      const g = await sharp(src)
        .extract({
          left: Math.round((meta.width - cw) / 2),
          top: Math.round((meta.height - ch) / 2),
          width: cw,
          height: ch
        })
        .resize(1000, 667, { fit: 'cover' })
        .webp({ quality: 78 })
        .toFile(cropOut);

      report.push({ out: path.relative(ROOT, coverOut), kb: Math.round(c.size / 1024) });
      report.push({ out: path.relative(ROOT, cropOut), kb: Math.round(g.size / 1024) });
    }
  }

  console.table(report);
  console.log(`[assets] 完成 ${report.length} 个文件`);
}

main().catch((e) => {
  console.error('[assets] 失败：', e.message);
  process.exit(1);
});

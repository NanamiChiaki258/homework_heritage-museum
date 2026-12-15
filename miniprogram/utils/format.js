/**
 * 展示层格式化
 * ------------------------------------------------------------
 * WXML 表达式不支持函数调用与可选链，所有派生文案必须在 JS 里算好塞进 data，
 * 所以统一放这里，页面只做取值。
 */

/** 1.2 万这种紧凑写法；小于 1 万保持原样，避免「0.0 万」 */
function compact(n) {
  const v = Number(n) || 0;
  if (v >= 10000) return (v / 10000).toFixed(1).replace(/\.0$/, '') + '万';
  return String(v);
}

/** ISO / 'YYYY-MM-DD HH:mm:ss' → 'YYYY-MM-DD' */
function dateOnly(s) {
  if (!s) return '';
  const m = String(s).match(/(\d{4})-(\d{2})-(\d{2})/);
  return m ? m[1] + '-' + m[2] + '-' + m[3] : String(s).slice(0, 10);
}

/** 正文按空行/换行切段，供 WXML 逐段渲染（WXML 里不能 split） */
function paragraphs(text) {
  if (!text) return [];
  return String(text)
    .split(/\r?\n+/)
    .map(function (s) { return s.trim(); })
    .filter(function (s) { return s.length > 0; });
}

/** 级别 → 样式类名（国家级 / 省级 / 市级 三种色阶） */
function levelTone(level) {
  const s = String(level || '');
  if (s.indexOf('国家') >= 0) return 'lv lv--national';
  if (s.indexOf('省') >= 0) return 'lv lv--province';
  if (s.indexOf('市') >= 0 || s.indexOf('县') >= 0) return 'lv lv--city';
  return 'lv';
}

/** 昵称首字（按码点取，兼容 emoji） */
function initial(name) {
  const s = String(name || '').trim();
  if (!s) return '?';
  return Array.from(s)[0];
}

/** 摘要压到 max 字，超出加省略号（列表卡片用） */
function clip(text, max) {
  const s = String(text || '').replace(/\s+/g, ' ').trim();
  if (s.length <= max) return s;
  return s.slice(0, max) + '…';
}

module.exports = {
  compact: compact,
  dateOnly: dateOnly,
  paragraphs: paragraphs,
  levelTone: levelTone,
  initial: initial,
  clip: clip
};

/**
 * 列表/卡片视图模型
 * ------------------------------------------------------------
 * WXML 不能调用函数、不能写可选链，因此卡片需要的所有派生字段
 * （封面、级别样式类、浏览量紧凑写法、摘要截断）都在这里算好。
 * 首页、项目库、收藏、详情推荐共用这一份，保证同一条数据在各页长得一致。
 */

const format = require('./format');

function toCard(item) {
  return {
    id: item.id,
    title: item.title || '',
    cover: item.cover || '',
    coverFallback: item.coverFallback || '',
    summary: format.clip(item.summary, 40),
    region: item.region || '',
    level: item.heritage_level || '',
    levelClass: format.levelTone(item.heritage_level),
    cat: item.category_name || '',
    views: format.compact(item.view_count),
    favs: format.compact(item.favorite_count),
    date: format.dateOnly(item.updated_at || item.favored_at),
    favorited: !!item.favorited
  };
}

function toCards(list) {
  return (list || []).map(toCard);
}

/** 数据源徽标文案：在线 / 离线示例 */
function modeBadge(mode) {
  if (mode === 'remote') return { text: '在线数据', cls: 'badge badge--online' };
  if (mode === 'local') return { text: '离线示例', cls: 'badge badge--offline' };
  return { text: '检测中', cls: 'badge' };
}

module.exports = {
  toCard: toCard,
  toCards: toCards,
  modeBadge: modeBadge
};

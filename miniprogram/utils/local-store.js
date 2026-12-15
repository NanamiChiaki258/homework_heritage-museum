/**
 * 离线示例数据源（本地快照 + 本机收藏）
 * ------------------------------------------------------------
 * 只在「连不上后端」时启用，界面必须标注「离线示例」，不能与在线数据混为一谈。
 *
 * 与后端保持同一套语义：
 *   - 分页：page / pageSize，返回 { list, total, page, pageSize }
 *   - 筛选：keyword（标题+简介+地区模糊）、categoryId
 *   - 排序：latest（按更新时间倒序）/ hot（按浏览量倒序）
 *   - 列表只含已发布内容（快照本身就是 status=1 导出的）
 *
 * 收藏落在 wx.storage，仅本机可见，不会写服务器；切回在线后以服务器为准。
 */

const SNAPSHOT = require('../data/snapshot');
const KEYS = require('./keys');

const SORTS = {
  latest: function (a, b) {
    return String(b.updated_at).localeCompare(String(a.updated_at));
  },
  hot: function (a, b) {
    return (b.view_count || 0) - (a.view_count || 0);
  }
};

function readFavIds() {
  const raw = wx.getStorageSync(KEYS.LOCAL_FAV);
  return Array.isArray(raw) ? raw : [];
}

function writeFavIds(ids) {
  wx.setStorageSync(KEYS.LOCAL_FAV, ids);
}

function isFav(id) {
  return readFavIds().indexOf(Number(id)) >= 0;
}

function categories() {
  return SNAPSHOT.categories.map(function (c) {
    return { id: c.id, name: c.name, slug: c.slug, count: c.count };
  });
}

function decorate(item) {
  // 不修改快照本体，返回浅拷贝再挂 favorited，避免多次调用互相污染
  const copy = Object.assign({}, item);
  copy.favorited = isFav(item.id);
  copy.favorite_count = item.favorite_count + (copy.favorited ? 1 : 0);
  return copy;
}

function listItems(query) {
  const q = query || {};
  const page = Math.max(1, Number(q.page) || 1);
  const pageSize = Math.min(50, Math.max(1, Number(q.pageSize) || 10));
  const kw = String(q.keyword || '').trim().toLowerCase();
  const cid = q.categoryId ? Number(q.categoryId) : null;

  let rows = SNAPSHOT.items.filter(function (it) {
    if (cid && Number(it.category_id) !== cid) return false;
    if (!kw) return true;
    // 与后端 GET /api/items 的 keyword 口径一致：只匹配名称与简介
    const hay = [it.title, it.summary].join(' ').toLowerCase();
    return hay.indexOf(kw) >= 0;
  });

  const sortFn = SORTS[q.sort] || SORTS.latest;
  rows = rows.slice().sort(sortFn);

  const total = rows.length;
  const start = (page - 1) * pageSize;
  return {
    list: rows.slice(start, start + pageSize).map(decorate),
    total: total,
    page: page,
    pageSize: pageSize
  };
}

function getItem(id) {
  const target = SNAPSHOT.items.filter(function (it) {
    return Number(it.id) === Number(id);
  })[0];
  if (!target) {
    const err = new Error('项目不存在或已下架');
    err.code = 1004;
    throw err;
  }
  return decorate(target);
}

function toggleFavorite(id) {
  const ids = readFavIds();
  const idx = ids.indexOf(Number(id));
  let favorited;
  if (idx >= 0) {
    ids.splice(idx, 1);
    favorited = false;
  } else {
    ids.unshift(Number(id));
    favorited = true;
  }
  writeFavIds(ids);
  const base = SNAPSHOT.items.filter(function (it) {
    return Number(it.id) === Number(id);
  })[0];
  return {
    favorited: favorited,
    favoriteCount: (base ? base.favorite_count : 0) + (favorited ? 1 : 0)
  };
}

function listFavorites() {
  const ids = readFavIds();
  const rows = ids
    .map(function (id) {
      return SNAPSHOT.items.filter(function (it) {
        return Number(it.id) === Number(id);
      })[0];
    })
    .filter(Boolean)
    .map(function (it) {
      const copy = decorate(it);
      copy.favorited = true;
      return copy;
    });
  return rows;
}

function clearLocal() {
  wx.removeStorageSync(KEYS.LOCAL_FAV);
}

module.exports = {
  snapshot: SNAPSHOT,
  categories: categories,
  listItems: listItems,
  getItem: getItem,
  toggleFavorite: toggleFavorite,
  listFavorites: listFavorites,
  isFav: isFav,
  clearLocal: clearLocal
};

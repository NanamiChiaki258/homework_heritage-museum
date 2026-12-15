/**
 * 分类、收藏、统计 三个轻量服务
 */
const { db } = require('../db');
const { BizError, CODES } = require('../utils/response');
const { requireStr, optionalStr } = require('../utils/validate');

/* ---------------- 分类 ---------------- */

const categoryService = {
  list({ onlyEnabled = false } = {}) {
    const sql = onlyEnabled
      ? 'SELECT * FROM categories WHERE status = 1 ORDER BY sort ASC, id ASC'
      : 'SELECT * FROM categories ORDER BY sort ASC, id ASC';
    return db.prepare(sql).all();
  },
  create(body) {
    const name = requireStr(body.name, '分类名称', 20);
    const slug = requireStr(body.slug, '分类标识', 30);
    if (!/^[a-z0-9-]+$/.test(slug)) throw new BizError(CODES.PARAM, '分类标识只能包含小写字母、数字与短横线');
    const dup = db.prepare('SELECT id FROM categories WHERE name = ? OR slug = ?').get(name, slug);
    if (dup) throw new BizError(CODES.PARAM, '分类名称或标识已存在');
    const info = db
      .prepare('INSERT INTO categories (name, slug, sort) VALUES (?, ?, ?)')
      .run(name, slug, Number(body.sort) || 0);
    return db.prepare('SELECT * FROM categories WHERE id = ?').get(Number(info.lastInsertRowid));
  },
  update(id, body) {
    const row = db.prepare('SELECT id FROM categories WHERE id = ?').get(id);
    if (!row) throw new BizError(CODES.NOT_FOUND, '分类不存在');
    const name = requireStr(body.name, '分类名称', 20);
    const dup = db.prepare('SELECT id FROM categories WHERE (name = ?) AND id <> ?').get(name, id);
    if (dup) throw new BizError(CODES.PARAM, '分类名称已存在');
    db.prepare('UPDATE categories SET name = ?, sort = ?, status = ? WHERE id = ?').run(
      name,
      Number(body.sort) || 0,
      Number(body.status) === 0 ? 0 : 1,
      id
    );
    return db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
  },
  remove(id) {
    // 有项目在用的分类不允许删除，避免出现无分类的孤儿项目
    const used = db.prepare('SELECT COUNT(1) AS n FROM items WHERE category_id = ?').get(id).n;
    if (used > 0) throw new BizError(CODES.PARAM, `该分类下还有 ${used} 个项目，无法删除`);
    const info = db.prepare('DELETE FROM categories WHERE id = ?').run(id);
    if (info.changes === 0) throw new BizError(CODES.NOT_FOUND, '分类不存在');
    return { id: Number(id) };
  }
};

/* ---------------- 收藏 ---------------- */

const favoriteService = {
  /** 收藏 / 取消收藏（幂等切换），同步维护 items.favorite_count */
  toggle(uid, itemId) {
    const id = Number(itemId);
    const item = db.prepare('SELECT id FROM items WHERE id = ?').get(id);
    if (!item) throw new BizError(CODES.NOT_FOUND, '非遗项目不存在');

    const exist = db.prepare('SELECT id FROM favorites WHERE user_id = ? AND item_id = ?').get(uid, id);
    const tx = db.transaction(() => {
      if (exist) {
        db.prepare('DELETE FROM favorites WHERE id = ?').run(exist.id);
        db.prepare('UPDATE items SET favorite_count = MAX(favorite_count - 1, 0) WHERE id = ?').run(id);
        return { favorited: false };
      }
      db.prepare('INSERT INTO favorites (user_id, item_id) VALUES (?, ?)').run(uid, id);
      db.prepare('UPDATE items SET favorite_count = favorite_count + 1 WHERE id = ?').run(id);
      return { favorited: true };
    });
    const result = tx();
    const count = db.prepare('SELECT favorite_count FROM items WHERE id = ?').get(id).favorite_count;
    return { ...result, favoriteCount: count };
  },

  /** 我的收藏列表（含项目摘要，供移动端「我的」页展示） */
  listMine(uid) {
    return db
      .prepare(
        `SELECT f.id, f.created_at, i.id AS item_id, i.title, i.summary, i.cover_url,
                i.region, i.heritage_level, c.name AS category_name
           FROM favorites f
           JOIN items i ON i.id = f.item_id
           LEFT JOIN categories c ON c.id = i.category_id
          WHERE f.user_id = ?
          ORDER BY f.created_at DESC`
      )
      .all(uid);
  },

  /** 某项目是否已被当前用户收藏 */
  isFavorited(uid, itemId) {
    if (!uid) return false;
    return !!db.prepare('SELECT id FROM favorites WHERE user_id = ? AND item_id = ?').get(uid, itemId);
  }
};

/* ---------------- 统计看板 ---------------- */

const statsService = {
  overview() {
    const one = (sql) => db.prepare(sql).get().n;
    const totalItems = one('SELECT COUNT(1) AS n FROM items');
    const published = one('SELECT COUNT(1) AS n FROM items WHERE status = 1');
    const pending = one('SELECT COUNT(1) AS n FROM items WHERE status = 0');
    const categories = one('SELECT COUNT(1) AS n FROM categories');
    const views = one('SELECT COALESCE(SUM(view_count), 0) AS n FROM items');
    // 累计收藏：与列表页「浏览 / 收藏」列口径一致，取各项目收藏计数字段之和
    const favorites = one('SELECT COALESCE(SUM(favorite_count), 0) AS n FROM items');

    // 各分类项目数（看板柱状图）
    const byCategory = db
      .prepare(
        `SELECT c.name, COUNT(i.id) AS value
           FROM categories c LEFT JOIN items i ON i.category_id = c.id
          GROUP BY c.id ORDER BY c.sort ASC`
      )
      .all();

    // 浏览量 Top5（看板排行）
    const topItems = db
      .prepare('SELECT id, title, view_count, favorite_count FROM items ORDER BY view_count DESC LIMIT 5')
      .all();

    return { totalItems, published, pending, categories, views, favorites, byCategory, topItems };
  }
};

module.exports = { categoryService, favoriteService, statsService, optionalStr };

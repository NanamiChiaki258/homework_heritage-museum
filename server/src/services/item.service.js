/**
 * 非遗项目服务：列表/详情/增删改/上下架 + 图集 + 时间轴
 * 全部使用 better-sqlite3 的 prepare + 命名参数，天然参数化，杜绝 SQL 拼接注入
 */
const { db } = require('../db');
const { BizError, CODES } = require('../utils/response');
const { pageParams, requireStr, optionalStr, oneOf, oneOfStr } = require('../utils/validate');

const STATUS = [0, 1, 2]; // 0 待审核 / 1 已发布 / 2 已下架

// 排序白名单：只允许这两个值，直接映射为固定 SQL 片段，不接受外部拼接
const SORTS = {
  latest: 'i.updated_at DESC, i.id DESC',
  hot: 'i.view_count DESC, i.id DESC'
};

const LIST_FIELDS = `
  i.id, i.title, i.summary, i.cover_url, i.region, i.heritage_level,
  i.inheritor, i.year, i.status, i.view_count, i.favorite_count,
  i.created_at, i.updated_at, c.name AS category_name
`;

/**
 * 列表（管理端可看全部状态；PC 门户与移动端只传 status=1）
 * sort：latest 按更新时间（默认），hot 按浏览量降序
 */
function list(query) {
  const { page, pageSize, offset } = pageParams(query);
  const keyword = optionalStr(query.keyword, '关键词', 50);
  const categoryId = query.categoryId ? Number(query.categoryId) : null;
  const status = oneOf(query.status, STATUS, 'status', null);
  const sort = oneOfStr(query.sort, Object.keys(SORTS), 'sort', 'latest');

  const where = ['1 = 1'];
  const params = {};
  if (keyword) {
    // 名称与简介都命中；与离线快照 local-store 的匹配口径保持一致
    where.push('(i.title LIKE @kw OR i.summary LIKE @kw)');
    params.kw = `%${keyword}%`;
  }
  if (categoryId) {
    where.push('i.category_id = @cid');
    params.cid = categoryId;
  }
  if (status !== null) {
    where.push('i.status = @status');
    params.status = status;
  }
  const whereSql = where.join(' AND ');

  const total = db
    .prepare(`SELECT COUNT(1) AS n FROM items i WHERE ${whereSql}`)
    .get(params).n;

  const rows = db
    .prepare(
      `SELECT ${LIST_FIELDS}
         FROM items i LEFT JOIN categories c ON c.id = i.category_id
        WHERE ${whereSql}
        ORDER BY ${SORTS[sort]}
        LIMIT @limit OFFSET @offset`
    )
    .all({ ...params, limit: pageSize, offset });

  return { list: rows, total, page, pageSize };
}

/** 详情：主表 + 图集 + 时间轴，并累加浏览量 */
function detail(id, { countView = true } = {}) {
  const item = db
    .prepare(
      `SELECT i.*, c.name AS category_name
         FROM items i LEFT JOIN categories c ON c.id = i.category_id
        WHERE i.id = ?`
    )
    .get(id);
  if (!item) throw new BizError(CODES.NOT_FOUND, '非遗项目不存在');

  item.images = db
    .prepare('SELECT id, url, caption, sort FROM item_images WHERE item_id = ? ORDER BY sort ASC, id ASC')
    .all(id);
  item.timeline = db
    .prepare(
      'SELECT id, year_label AS yearLabel, title, description, sort FROM timeline_events WHERE item_id = ? ORDER BY sort ASC, id ASC'
    )
    .all(id);

  if (countView) {
    db.prepare('UPDATE items SET view_count = view_count + 1 WHERE id = ?').run(id);
    item.view_count += 1;
  }
  return item;
}

/** 解析并校验写接口的入参 */
function normalizePayload(body) {
  const categoryId = Number(body.categoryId);
  if (!Number.isInteger(categoryId) || categoryId <= 0) {
    throw new BizError(CODES.PARAM, '请选择所属分类');
  }
  const cat = db.prepare('SELECT id FROM categories WHERE id = ?').get(categoryId);
  if (!cat) throw new BizError(CODES.PARAM, '所属分类不存在');

  const images = Array.isArray(body.images)
    ? body.images
        .filter((x) => x && x.url)
        .slice(0, 20)
        .map((x, idx) => ({
          url: optionalStr(x.url, '图片地址', 255),
          caption: optionalStr(x.caption, '图片说明', 100),
          sort: Number.isFinite(Number(x.sort)) ? Number(x.sort) : idx
        }))
    : [];

  const timeline = Array.isArray(body.timeline)
    ? body.timeline
        .filter((x) => x && x.yearLabel && x.title)
        .slice(0, 30)
        .map((x, idx) => ({
          yearLabel: requireStr(x.yearLabel, '时间轴年份', 20),
          title: requireStr(x.title, '时间轴标题', 100),
          description: optionalStr(x.description, '时间轴描述', 500),
          sort: Number.isFinite(Number(x.sort)) ? Number(x.sort) : idx
        }))
    : [];

  return {
    title: requireStr(body.title, '项目名称', 100),
    categoryId,
    summary: optionalStr(body.summary, '简介', 255),
    coverUrl: optionalStr(body.coverUrl, '封面地址', 255),
    videoUrl: optionalStr(body.videoUrl, '讲解视频地址', 255),
    content: optionalStr(body.content, '详情正文', 5000),
    region: optionalStr(body.region, '流布地区', 100),
    heritageLevel: optionalStr(body.heritageLevel, '保护级别', 20),
    inheritor: optionalStr(body.inheritor, '传承人', 100),
    year: optionalStr(body.year, '入选年份', 20),
    status: oneOf(body.status, STATUS, 'status', 0),
    images,
    timeline
  };
}

/** 新建（事务：主表 + 图集 + 时间轴一次成功或全部回滚） */
function create(body) {
  const p = normalizePayload(body);
  const tx = db.transaction(() => {
    const info = db
      .prepare(
        `INSERT INTO items (title, category_id, summary, cover_url, video_url, content, region,
                            heritage_level, inheritor, year, status)
         VALUES (@title, @categoryId, @summary, @coverUrl, @videoUrl, @content, @region,
                 @heritageLevel, @inheritor, @year, @status)`
      )
      .run(p);
    const id = Number(info.lastInsertRowid);
    insertChildren(id, p);
    return id;
  });
  return detail(tx(), { countView: false });
}

function insertChildren(itemId, p) {
  const stmtImg = db.prepare('INSERT INTO item_images (item_id, url, caption, sort) VALUES (?, ?, ?, ?)');
  p.images.forEach((img) => stmtImg.run(itemId, img.url, img.caption, img.sort));

  const stmtTl = db.prepare(
    'INSERT INTO timeline_events (item_id, year_label, title, description, sort) VALUES (?, ?, ?, ?, ?)'
  );
  p.timeline.forEach((t) => stmtTl.run(itemId, t.yearLabel, t.title, t.description, t.sort));
}

/** 更新（图集与时间轴采用「全量替换」，逻辑最简单也最不容易出现孤儿数据） */
function update(id, body) {
  const exist = db.prepare('SELECT id FROM items WHERE id = ?').get(id);
  if (!exist) throw new BizError(CODES.NOT_FOUND, '非遗项目不存在');
  const p = normalizePayload(body);

  const tx = db.transaction(() => {
    db.prepare(
      `UPDATE items
          SET title = @title, category_id = @categoryId, summary = @summary,
              cover_url = @coverUrl, video_url = @videoUrl, content = @content, region = @region,
              heritage_level = @heritageLevel, inheritor = @inheritor, year = @year,
              status = @status, updated_at = datetime('now','localtime')
        WHERE id = @id`
    ).run({ ...p, id });

    db.prepare('DELETE FROM item_images WHERE item_id = ?').run(id);
    db.prepare('DELETE FROM timeline_events WHERE item_id = ?').run(id);
    insertChildren(id, p);
  });
  tx();
  return detail(id, { countView: false });
}

/** 单独切换状态：发布 / 下架 / 退回待审核 */
function changeStatus(id, status) {
  const s = oneOf(status, STATUS, 'status', null);
  if (s === null) throw new BizError(CODES.PARAM, '缺少状态值');
  const info = db
    .prepare("UPDATE items SET status = ?, updated_at = datetime('now','localtime') WHERE id = ?")
    .run(s, id);
  if (info.changes === 0) throw new BizError(CODES.NOT_FOUND, '非遗项目不存在');
  return { id: Number(id), status: s };
}

/** 删除（图集与时间轴由外键 ON DELETE CASCADE 级联清理） */
function remove(id) {
  const info = db.prepare('DELETE FROM items WHERE id = ?').run(id);
  if (info.changes === 0) throw new BizError(CODES.NOT_FOUND, '非遗项目不存在');
  return { id: Number(id) };
}

module.exports = { list, detail, create, update, changeStatus, remove, STATUS };

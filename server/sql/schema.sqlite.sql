-- =============================================================
-- 《非遗·迹》本地非遗数字展馆 —— 数据库结构（SQLite 开发态）
-- 说明：字段命名、类型语义与 schema.mysql.sql 保持一致，
--       两份 DDL 可互为参照，便于生产环境切换到 MySQL。
-- =============================================================

-- 用户表：仅管理员角色（role=admin）与普通浏览用户（role=user）
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  username      TEXT    NOT NULL UNIQUE,              -- 登录名
  password_hash TEXT    NOT NULL,                     -- bcrypt 哈希，绝不存明文
  nickname      TEXT    NOT NULL DEFAULT '',
  role          TEXT    NOT NULL DEFAULT 'user',      -- admin / user
  status        INTEGER NOT NULL DEFAULT 1,           -- 1 正常 0 禁用
  created_at    TEXT    NOT NULL DEFAULT (datetime('now','localtime'))
);

-- 分类表：非遗门类（传统美术 / 传统技艺 / 传统戏剧 …）
CREATE TABLE IF NOT EXISTS categories (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  name       TEXT    NOT NULL UNIQUE,
  slug       TEXT    NOT NULL UNIQUE,
  sort       INTEGER NOT NULL DEFAULT 0,
  status     INTEGER NOT NULL DEFAULT 1,
  created_at TEXT    NOT NULL DEFAULT (datetime('now','localtime'))
);

-- 非遗项目主表
CREATE TABLE IF NOT EXISTS items (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  title          TEXT    NOT NULL,                    -- 项目名称
  category_id    INTEGER NOT NULL,
  summary        TEXT    NOT NULL DEFAULT '',         -- 一句话简介（列表页展示）
  cover_url      TEXT    NOT NULL DEFAULT '',         -- 封面（WebP）
  video_url      TEXT    NOT NULL DEFAULT '',         -- 数字人讲解视频（H.264 MP4）
  content        TEXT    NOT NULL DEFAULT '',         -- 详情富文本 / 长文本
  region         TEXT    NOT NULL DEFAULT '',         -- 流布地区
  heritage_level TEXT    NOT NULL DEFAULT '',         -- 国家级 / 省级 / 市级
  inheritor      TEXT    NOT NULL DEFAULT '',         -- 代表性传承人
  year           TEXT    NOT NULL DEFAULT '',         -- 入选名录年份
  status         INTEGER NOT NULL DEFAULT 0,          -- 0 待审核 1 已发布 2 已下架
  view_count     INTEGER NOT NULL DEFAULT 0,
  favorite_count INTEGER NOT NULL DEFAULT 0,
  created_at     TEXT    NOT NULL DEFAULT (datetime('now','localtime')),
  updated_at     TEXT    NOT NULL DEFAULT (datetime('now','localtime')),
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT
);
CREATE INDEX IF NOT EXISTS idx_items_category ON items(category_id);
CREATE INDEX IF NOT EXISTS idx_items_status   ON items(status);
CREATE INDEX IF NOT EXISTS idx_items_title    ON items(title);

-- 项目图集（一个项目多张图，按 sort 排序）
CREATE TABLE IF NOT EXISTS item_images (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  item_id    INTEGER NOT NULL,
  url        TEXT    NOT NULL,
  caption    TEXT    NOT NULL DEFAULT '',
  sort       INTEGER NOT NULL DEFAULT 0,
  created_at TEXT    NOT NULL DEFAULT (datetime('now','localtime')),
  FOREIGN KEY (item_id) REFERENCES items(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_images_item ON item_images(item_id);

-- 历史沿革时间轴
CREATE TABLE IF NOT EXISTS timeline_events (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  item_id     INTEGER NOT NULL,
  year_label  TEXT    NOT NULL,                       -- 年份或时期，如「明清」「1956」
  title       TEXT    NOT NULL,
  description TEXT    NOT NULL DEFAULT '',
  sort        INTEGER NOT NULL DEFAULT 0,
  FOREIGN KEY (item_id) REFERENCES items(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_timeline_item ON timeline_events(item_id);

-- 收藏表（同一用户对同一项目只允许一条）
CREATE TABLE IF NOT EXISTS favorites (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id    INTEGER NOT NULL,
  item_id    INTEGER NOT NULL,
  created_at TEXT    NOT NULL DEFAULT (datetime('now','localtime')),
  UNIQUE (user_id, item_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (item_id) REFERENCES items(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_fav_user ON favorites(user_id);

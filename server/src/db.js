/**
 * 数据访问层：统一封装 better-sqlite3 实例
 * - 首次启动自动建表（schema.sqlite.sql 幂等，可重复执行）
 * - 强制开启外键约束，保证 item_images / timeline_events 随项目级联删除
 * - 单文件数据库便于一天内跑通，切 MySQL 只需替换本文件为 mysql2 连接池
 */
const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const DATA_DIR = path.join(__dirname, '..', 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const DB_FILE = process.env.DB_FILE || path.join(DATA_DIR, 'heritage.db');
const db = new Database(DB_FILE);

// WAL 模式提升并发读性能；外键必须显式开启（SQLite 默认关闭）
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

/**
 * 建表（幂等）
 * 说明：schema.sqlite.sql 使用 CREATE TABLE IF NOT EXISTS，已存在的库不会重建；
 *       因此新增字段通过 ensureColumn 做一次轻量迁移，避免每次改表都删库重来。
 */
function initSchema() {
  const schemaPath = path.join(__dirname, '..', 'sql', 'schema.sqlite.sql');
  db.exec(fs.readFileSync(schemaPath, 'utf8'));
  ensureColumn('items', 'video_url', "TEXT NOT NULL DEFAULT ''");
}

/** 幂等加列：列已存在则跳过 */
function ensureColumn(table, column, definition) {
  const cols = db.prepare(`PRAGMA table_info(${table})`).all();
  if (cols.some((c) => c.name === column)) return;
  db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`);
  console.log(`[db] 迁移：${table}.${column} 已添加`);
}

module.exports = { db, initSchema, DB_FILE };

-- =============================================================
-- 《非遗·迹》本地非遗数字展馆 —— 数据库结构（MySQL 8 生产态）
-- 用法：mysql -u root -p < schema.mysql.sql
-- 与 schema.sqlite.sql 为同一套设计的两种方言实现
-- =============================================================

CREATE DATABASE IF NOT EXISTS heritage_museum
  DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE heritage_museum;

CREATE TABLE IF NOT EXISTS users (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username      VARCHAR(50)  NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,
  nickname      VARCHAR(50)  NOT NULL DEFAULT '',
  role          VARCHAR(10)  NOT NULL DEFAULT 'user',
  status        TINYINT      NOT NULL DEFAULT 1,
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS categories (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(50) NOT NULL UNIQUE,
  slug       VARCHAR(50) NOT NULL UNIQUE,
  sort       INT         NOT NULL DEFAULT 0,
  status     TINYINT     NOT NULL DEFAULT 1,
  created_at DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS items (
  id             INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title          VARCHAR(100)  NOT NULL,
  category_id    INT UNSIGNED  NOT NULL,
  summary        VARCHAR(255)  NOT NULL DEFAULT '',
  cover_url      VARCHAR(255)  NOT NULL DEFAULT '',
  video_url      VARCHAR(255)  NOT NULL DEFAULT '' COMMENT '数字人讲解视频',
  content        MEDIUMTEXT    NULL,
  region         VARCHAR(100)  NOT NULL DEFAULT '',
  heritage_level VARCHAR(20)   NOT NULL DEFAULT '',
  inheritor      VARCHAR(100)  NOT NULL DEFAULT '',
  year           VARCHAR(20)   NOT NULL DEFAULT '',
  status         TINYINT       NOT NULL DEFAULT 0 COMMENT '0待审核 1已发布 2已下架',
  view_count     INT UNSIGNED  NOT NULL DEFAULT 0,
  favorite_count INT UNSIGNED  NOT NULL DEFAULT 0,
  created_at     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_items_category (category_id),
  KEY idx_items_status   (status),
  KEY idx_items_title    (title),
  CONSTRAINT fk_items_category FOREIGN KEY (category_id) REFERENCES categories(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS item_images (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  item_id    INT UNSIGNED  NOT NULL,
  url        VARCHAR(255)  NOT NULL,
  caption    VARCHAR(255)  NOT NULL DEFAULT '',
  sort       INT           NOT NULL DEFAULT 0,
  created_at DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_images_item (item_id),
  CONSTRAINT fk_images_item FOREIGN KEY (item_id) REFERENCES items(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS timeline_events (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  item_id     INT UNSIGNED  NOT NULL,
  year_label  VARCHAR(50)   NOT NULL,
  title       VARCHAR(100)  NOT NULL,
  description VARCHAR(500)  NOT NULL DEFAULT '',
  sort        INT           NOT NULL DEFAULT 0,
  KEY idx_timeline_item (item_id),
  CONSTRAINT fk_timeline_item FOREIGN KEY (item_id) REFERENCES items(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS favorites (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id    INT UNSIGNED NOT NULL,
  item_id    INT UNSIGNED NOT NULL,
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uk_fav_user_item (user_id, item_id),
  KEY idx_fav_user (user_id),
  CONSTRAINT fk_fav_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_fav_item FOREIGN KEY (item_id) REFERENCES items(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

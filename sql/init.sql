-- =========================================================
-- 点菜系统数据库初始化脚本
-- =========================================================

CREATE DATABASE IF NOT EXISTS `order_demo`
  DEFAULT CHARACTER SET utf8mb4
  DEFAULT COLLATE utf8mb4_unicode_ci;

USE `order_demo`;

-- ---------------------------------------------------------
-- 菜品分类表
-- ---------------------------------------------------------
DROP TABLE IF EXISTS `category`;
CREATE TABLE `category` (
  `id`         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name`       VARCHAR(64)  NOT NULL COMMENT '分类名称',
  `sort`       INT          NOT NULL DEFAULT 0 COMMENT '排序值，越小越靠前',
  `created_at` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_category_name` (`name`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT '菜品分类';

-- ---------------------------------------------------------
-- 菜品表
-- ---------------------------------------------------------
DROP TABLE IF EXISTS `dish`;
CREATE TABLE `dish` (
  `id`          INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  `category_id` INT UNSIGNED  NOT NULL COMMENT '所属分类',
  `name`        VARCHAR(128)  NOT NULL COMMENT '菜品名称',
  `price`       DECIMAL(10,2) NOT NULL DEFAULT 0.00 COMMENT '单价',
  `image`       VARCHAR(255)  NOT NULL DEFAULT '' COMMENT '图片URL',
  `description` VARCHAR(500)  NOT NULL DEFAULT '' COMMENT '描述',
  `status`      TINYINT       NOT NULL DEFAULT 1 COMMENT '1上架 0下架',
  `created_at`  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`  DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_dish_category` (`category_id`),
  KEY `idx_dish_status` (`status`),
  CONSTRAINT `fk_dish_category` FOREIGN KEY (`category_id`)
    REFERENCES `category` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT '菜品';

-- ---------------------------------------------------------
-- 桌台表
-- ---------------------------------------------------------
DROP TABLE IF EXISTS `dining_table`;
CREATE TABLE `dining_table` (
  `id`         INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `name`       VARCHAR(32)  NOT NULL COMMENT '桌台名称，如 A1、包间01',
  `seats`      INT          NOT NULL DEFAULT 4 COMMENT '可容纳人数',
  `status`     TINYINT      NOT NULL DEFAULT 0 COMMENT '0空闲 1就餐中',
  `created_at` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_table_name` (`name`)
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT '桌台';

-- ---------------------------------------------------------
-- 订单表
-- ---------------------------------------------------------
DROP TABLE IF EXISTS `orders`;
CREATE TABLE `orders` (
  `id`           INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  `order_no`     VARCHAR(32)   NOT NULL COMMENT '订单号',
  `table_id`     INT UNSIGNED  NOT NULL COMMENT '桌台ID',
  `total_amount` DECIMAL(10,2) NOT NULL DEFAULT 0.00 COMMENT '订单总金额',
  `status`       TINYINT       NOT NULL DEFAULT 0 COMMENT '0待支付 1已支付 2已取消',
  `remark`       VARCHAR(255)  NOT NULL DEFAULT '' COMMENT '备注',
  `created_at`   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at`   DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  `paid_at`      DATETIME      NULL DEFAULT NULL COMMENT '支付时间',
  PRIMARY KEY (`id`),
  UNIQUE KEY `uk_order_no` (`order_no`),
  KEY `idx_order_table` (`table_id`),
  KEY `idx_order_status` (`status`),
  CONSTRAINT `fk_order_table` FOREIGN KEY (`table_id`)
    REFERENCES `dining_table` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT '订单';

-- ---------------------------------------------------------
-- 订单明细表
-- ---------------------------------------------------------
DROP TABLE IF EXISTS `order_item`;
CREATE TABLE `order_item` (
  `id`         INT UNSIGNED  NOT NULL AUTO_INCREMENT,
  `order_id`   INT UNSIGNED  NOT NULL COMMENT '订单ID',
  `dish_id`    INT UNSIGNED  NOT NULL COMMENT '菜品ID',
  `dish_name`  VARCHAR(128)  NOT NULL COMMENT '下单时菜品名称快照',
  `unit_price` DECIMAL(10,2) NOT NULL COMMENT '下单时单价快照',
  `quantity`   INT           NOT NULL DEFAULT 1 COMMENT '数量',
  `subtotal`   DECIMAL(10,2) NOT NULL COMMENT '小计 = unit_price * quantity',
  `remark`     VARCHAR(255)  NOT NULL DEFAULT '' COMMENT '备注，如不要辣',
  `created_at` DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_item_order` (`order_id`),
  KEY `idx_item_dish` (`dish_id`),
  CONSTRAINT `fk_item_order` FOREIGN KEY (`order_id`)
    REFERENCES `orders` (`id`) ON DELETE CASCADE ON UPDATE CASCADE,
  CONSTRAINT `fk_item_dish` FOREIGN KEY (`dish_id`)
    REFERENCES `dish` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4 COMMENT '订单明细';

-- =========================================================
-- 初始化示例数据
-- =========================================================

INSERT INTO `category` (`name`, `sort`) VALUES
  ('热菜', 1),
  ('凉菜', 2),
  ('主食', 3),
  ('饮品', 4),
  ('汤类', 5);

INSERT INTO `dish` (`category_id`, `name`, `price`, `image`, `description`, `status`) VALUES
  (1, '宫保鸡丁',   28.00, 'https://picsum.photos/seed/gongbao/400/300',  '经典川菜，鸡丁花生甜辣开胃', 1),
  (1, '麻婆豆腐',   18.00, 'https://picsum.photos/seed/mapo/400/300',     '麻辣鲜香，下饭神器',         1),
  (1, '红烧肉',     38.00, 'https://picsum.photos/seed/hongshao/400/300', '肥而不腻，入口即化',         1),
  (1, '鱼香肉丝',   26.00, 'https://picsum.photos/seed/yuxiang/400/300',  '酸甜辣口，配米饭一绝',       1),
  (2, '凉拌黄瓜',   12.00, 'https://picsum.photos/seed/cucumber/400/300', '清爽开胃',                   1),
  (2, '口水鸡',     32.00, 'https://picsum.photos/seed/koushui/400/300',  '麻辣鲜香的川式凉菜',         1),
  (3, '米饭',        2.00, 'https://picsum.photos/seed/rice/400/300',     '一碗白米饭',                 1),
  (3, '蛋炒饭',     15.00, 'https://picsum.photos/seed/eggrice/400/300',  '蛋香浓郁',                   1),
  (4, '可乐',        6.00, 'https://picsum.photos/seed/cola/400/300',     '冰镇可乐 330ml',             1),
  (4, '雪碧',        6.00, 'https://picsum.photos/seed/sprite/400/300',   '冰镇雪碧 330ml',             1),
  (4, '柠檬水',      8.00, 'https://picsum.photos/seed/lemon/400/300',    '鲜柠檬泡制',                 1),
  (5, '紫菜蛋花汤', 10.00, 'https://picsum.photos/seed/soup/400/300',     '清淡爽口',                   1),
  (5, '酸辣汤',     12.00, 'https://picsum.photos/seed/sour/400/300',     '酸辣开胃',                   1);

INSERT INTO `dining_table` (`name`, `seats`, `status`) VALUES
  ('A1', 4, 0),
  ('A2', 4, 0),
  ('A3', 6, 0),
  ('B1', 8, 0),
  ('B2', 8, 0),
  ('包间01', 10, 0),
  ('包间02', 10, 0);

# 点菜系统 (Order Demo)

基于 **TypeScript + Express + MySQL** 的全栈点菜系统示例。
包含顾客点餐页和后台管理页，覆盖菜品/分类/桌台/订单四大模块，支持下单事务、订单结账与桌台状态联动。

## ✨ 功能

- **顾客端**：分类浏览菜品、加入购物车、选桌台、提交订单。
- **后台管理**：
  - 订单：列表筛选（状态 / 日期）、查看详情、结账、取消
  - 菜品：增删改查、上下架切换、按分类/关键字筛选
  - 分类：增删改查（含菜品数量校验）
  - 桌台：增删改查、状态显示（空闲 / 就餐中）
- **下单流程**：事务保证订单与明细一致；桌台自动置为「就餐中」；结账/取消后若该桌无未支付单则置为「空闲」。

## 🛠️ 技术栈

| 层 | 技术 |
| ---- | ---- |
| 后端 | Node.js + Express 4 + TypeScript 5 |
| 数据库 | MySQL 5.7+ / 8.x（mysql2 连接池 + 事务） |
| 前端 | Vue 3（CDN，免构建） + 原生 CSS |

## 📂 目录结构

```
orderDemo/
├── public/                    # 前端静态资源（直接由 Express 托管）
│   ├── index.html             # 顾客点餐页
│   ├── admin.html             # 后台管理页
│   ├── css/style.css
│   └── js/{customer.js, admin.js}
├── sql/init.sql               # 数据库 DDL + 示例数据
└── src/
    ├── app.ts                 # 应用入口
    ├── config/db.ts           # MySQL 连接池 + withTransaction
    ├── controllers/           # HTTP 控制器
    ├── services/              # 业务逻辑（含事务）
    ├── routes/                # Express 路由
    ├── middleware/errorHandler.ts
    ├── models/types.ts        # TS 类型定义
    └── scripts/initDb.ts      # 一键执行 sql/init.sql
```

## 🚀 快速开始

### 1. 准备环境

- Node.js 18+
- MySQL 5.7+（已启动，账号有建库权限）

### 2. 安装依赖

```bash
cd orderDemo
npm install
```

### 3. 配置数据库

复制 `.env.example` 为 `.env`，按需修改：

```env
PORT=8088

DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=root
DB_NAME=order_demo
```

### 4. 初始化数据库

二选一：

**方式 A**：用项目内置脚本（推荐）

```bash
npm run db:init
```

**方式 B**：手动执行 SQL

```bash
mysql -uroot -p < sql/init.sql
```

执行后会创建 `order_demo` 库及 5 张表，并插入示例分类/菜品/桌台。

### 5. 启动服务

开发模式（热重载）：

```bash
npm run dev
```

生产模式：

```bash
npm run build
npm start
```

### 6. 访问

- 顾客端：<http://localhost:8088/>
- 后台管理：<http://localhost:8088/admin.html>
- 健康检查：<http://localhost:8088/api/health>

## 📡 API 一览

所有接口统一返回 `{ code, data, message }` 格式，`code === 0` 为成功。

| 方法 | 路径 | 说明 |
| --- | --- | --- |
| GET | `/api/categories` | 分类列表 |
| POST | `/api/categories` | 创建分类 `{name, sort}` |
| PUT | `/api/categories/:id` | 更新分类 |
| DELETE | `/api/categories/:id` | 删除分类（有菜品则禁止） |
| GET | `/api/dishes?category_id=&status=&keyword=` | 菜品列表（含分类名） |
| POST | `/api/dishes` | 创建菜品 |
| PUT | `/api/dishes/:id` | 更新菜品 |
| PATCH | `/api/dishes/:id/status` | 上下架 `{status: 0\|1}` |
| DELETE | `/api/dishes/:id` | 删除菜品（有订单则禁止） |
| GET | `/api/tables` | 桌台列表 |
| POST | `/api/tables` | 创建桌台 |
| PUT | `/api/tables/:id` | 更新桌台 |
| DELETE | `/api/tables/:id` | 删除桌台 |
| GET | `/api/orders?status=&table_id=&date=YYYY-MM-DD` | 订单列表 |
| GET | `/api/orders/:id` | 订单详情（含明细） |
| POST | `/api/orders` | 下单 `{table_id, remark, items: [{dish_id, quantity, remark}]}` |
| POST | `/api/orders/:id/pay` | 结账 |
| POST | `/api/orders/:id/cancel` | 取消订单 |

### 下单示例

```bash
curl -X POST http://localhost:8088/api/orders \
  -H "Content-Type: application/json" \
  -d '{
    "table_id": 1,
    "remark": "不要香菜",
    "items": [
      { "dish_id": 1, "quantity": 2 },
      { "dish_id": 7, "quantity": 3, "remark": "多盛点" }
    ]
  }'
```

## 🗃️ 数据模型

| 表 | 说明 |
| --- | --- |
| `category` | 菜品分类 |
| `dish` | 菜品（含价格、图片、上下架状态） |
| `dining_table` | 桌台（含座位数、就餐状态） |
| `orders` | 订单（含订单号、桌台、总额、状态、支付时间） |
| `order_item` | 订单明细（保存下单时的菜名/单价快照，避免菜品后续修改影响历史订单） |

外键关系：

- `dish.category_id → category.id`
- `orders.table_id → dining_table.id`
- `order_item.order_id → orders.id`（级联删除）
- `order_item.dish_id → dish.id`

## 🔒 事务说明

`createOrder` 使用单一事务完成：

1. 锁定桌台行（`SELECT ... FOR UPDATE`）
2. 校验所有菜品存在且已上架
3. 计算总金额，写入 `orders`
4. 批量写入 `order_item`
5. 将桌台置为「就餐中」

任意步骤失败将整体回滚，保证数据一致。

## 📝 License

MIT

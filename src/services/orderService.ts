import { RowDataPacket, ResultSetHeader } from 'mysql2';
import pool, { withTransaction } from '../config/db';
import {
  CreateOrderInput,
  Dish,
  HttpError,
  Order,
  OrderDetail,
  OrderItem,
  OrderStatus
} from '../models/types';

export interface OrderQuery {
  status?: number;
  table_id?: number;
  date?: string;
}

function generateOrderNo(): string {
  const now = new Date();
  const ts =
    now.getFullYear().toString() +
    String(now.getMonth() + 1).padStart(2, '0') +
    String(now.getDate()).padStart(2, '0') +
    String(now.getHours()).padStart(2, '0') +
    String(now.getMinutes()).padStart(2, '0') +
    String(now.getSeconds()).padStart(2, '0');
  const rand = Math.floor(Math.random() * 9000 + 1000);
  return `ON${ts}${rand}`;
}

export async function listOrders(query: OrderQuery = {}): Promise<(Order & { table_name: string })[]> {
  const where: string[] = [];
  const params: (string | number)[] = [];

  if (query.status !== undefined) {
    where.push('o.status = ?');
    params.push(query.status);
  }
  if (query.table_id !== undefined) {
    where.push('o.table_id = ?');
    params.push(query.table_id);
  }
  if (query.date) {
    where.push('DATE(o.created_at) = ?');
    params.push(query.date);
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
  const sql = `
    SELECT o.id, o.order_no, o.table_id, o.total_amount, o.status, o.remark,
           o.created_at, o.updated_at, o.paid_at, t.name AS table_name
      FROM orders o
      LEFT JOIN dining_table t ON t.id = o.table_id
      ${whereSql}
     ORDER BY o.id DESC
     LIMIT 200
  `;
  const [rows] = await pool.query<(Order & { table_name: string } & RowDataPacket)[]>(sql, params);
  return rows;
}

export async function getOrderDetail(id: number): Promise<OrderDetail> {
  const [orderRows] = await pool.query<(Order & { table_name: string } & RowDataPacket)[]>(
    `SELECT o.id, o.order_no, o.table_id, o.total_amount, o.status, o.remark,
            o.created_at, o.updated_at, o.paid_at, t.name AS table_name
       FROM orders o
       LEFT JOIN dining_table t ON t.id = o.table_id
      WHERE o.id = ?`,
    [id]
  );
  if (orderRows.length === 0) {
    throw new HttpError(404, `订单 ${id} 不存在`);
  }

  const [itemRows] = await pool.query<(OrderItem & RowDataPacket)[]>(
    `SELECT id, order_id, dish_id, dish_name, unit_price, quantity, subtotal, remark, created_at
       FROM order_item
      WHERE order_id = ?
      ORDER BY id ASC`,
    [id]
  );

  return { ...orderRows[0], items: itemRows };
}

export async function createOrder(input: CreateOrderInput): Promise<OrderDetail> {
  if (!input.items || input.items.length === 0) {
    throw new HttpError(400, '订单至少包含一个菜品');
  }
  for (const item of input.items) {
    if (!Number.isInteger(item.dish_id) || item.dish_id <= 0) {
      throw new HttpError(400, 'dish_id 无效');
    }
    if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
      throw new HttpError(400, 'quantity 必须为正整数');
    }
  }

  const orderId = await withTransaction(async (conn) => {
    const [tableRows] = await conn.query<RowDataPacket[]>(
      'SELECT id, status FROM dining_table WHERE id = ? FOR UPDATE',
      [input.table_id]
    );
    if (tableRows.length === 0) {
      throw new HttpError(404, `桌台 ${input.table_id} 不存在`);
    }

    const dishIds = input.items.map((i) => i.dish_id);
    const [dishRows] = await conn.query<(Dish & RowDataPacket)[]>(
      `SELECT id, name, price, status FROM dish WHERE id IN (${dishIds.map(() => '?').join(',')})`,
      dishIds
    );
    const dishMap = new Map<number, Dish>();
    for (const d of dishRows) {
      dishMap.set(d.id, d);
    }
    for (const item of input.items) {
      const dish = dishMap.get(item.dish_id);
      if (!dish) {
        throw new HttpError(400, `菜品 ${item.dish_id} 不存在`);
      }
      if (dish.status !== 1) {
        throw new HttpError(400, `菜品 ${dish.name} 已下架`);
      }
    }

    let total = 0;
    const itemRows = input.items.map((item) => {
      const dish = dishMap.get(item.dish_id) as Dish;
      const subtotal = Number((dish.price * item.quantity).toFixed(2));
      total += subtotal;
      return {
        dish_id: dish.id,
        dish_name: dish.name,
        unit_price: dish.price,
        quantity: item.quantity,
        subtotal,
        remark: (item.remark || '').toString()
      };
    });
    total = Number(total.toFixed(2));

    const orderNo = generateOrderNo();
    const [orderResult] = await conn.query<ResultSetHeader>(
      `INSERT INTO orders (order_no, table_id, total_amount, status, remark)
       VALUES (?, ?, ?, ?, ?)`,
      [orderNo, input.table_id, total, OrderStatus.Pending, (input.remark || '').toString()]
    );
    const newOrderId = orderResult.insertId;

    const itemValues: (string | number)[] = [];
    const placeholders: string[] = [];
    for (const r of itemRows) {
      placeholders.push('(?, ?, ?, ?, ?, ?, ?)');
      itemValues.push(
        newOrderId,
        r.dish_id,
        r.dish_name,
        r.unit_price,
        r.quantity,
        r.subtotal,
        r.remark
      );
    }
    await conn.query(
      `INSERT INTO order_item
        (order_id, dish_id, dish_name, unit_price, quantity, subtotal, remark)
       VALUES ${placeholders.join(',')}`,
      itemValues
    );

    await conn.query(
      'UPDATE dining_table SET status = 1 WHERE id = ?',
      [input.table_id]
    );

    return newOrderId;
  });

  return getOrderDetail(orderId);
}

export async function payOrder(id: number): Promise<OrderDetail> {
  await withTransaction(async (conn) => {
    const [rows] = await conn.query<(Order & RowDataPacket)[]>(
      'SELECT id, table_id, status FROM orders WHERE id = ? FOR UPDATE',
      [id]
    );
    if (rows.length === 0) {
      throw new HttpError(404, `订单 ${id} 不存在`);
    }
    const order = rows[0];
    if (order.status !== OrderStatus.Pending) {
      throw new HttpError(400, '订单状态不允许支付');
    }

    await conn.query(
      `UPDATE orders SET status = ?, paid_at = NOW() WHERE id = ?`,
      [OrderStatus.Paid, id]
    );

    const [otherRows] = await conn.query<RowDataPacket[]>(
      `SELECT COUNT(*) AS cnt FROM orders
        WHERE table_id = ? AND status = ? AND id <> ?`,
      [order.table_id, OrderStatus.Pending, id]
    );
    const otherPending = Number(otherRows[0].cnt);
    if (otherPending === 0) {
      await conn.query('UPDATE dining_table SET status = 0 WHERE id = ?', [order.table_id]);
    }
  });

  return getOrderDetail(id);
}

export async function cancelOrder(id: number): Promise<OrderDetail> {
  await withTransaction(async (conn) => {
    const [rows] = await conn.query<(Order & RowDataPacket)[]>(
      'SELECT id, table_id, status FROM orders WHERE id = ? FOR UPDATE',
      [id]
    );
    if (rows.length === 0) {
      throw new HttpError(404, `订单 ${id} 不存在`);
    }
    const order = rows[0];
    if (order.status !== OrderStatus.Pending) {
      throw new HttpError(400, '只有待支付订单可以取消');
    }

    await conn.query(
      'UPDATE orders SET status = ? WHERE id = ?',
      [OrderStatus.Cancelled, id]
    );

    const [otherRows] = await conn.query<RowDataPacket[]>(
      `SELECT COUNT(*) AS cnt FROM orders
        WHERE table_id = ? AND status = ? AND id <> ?`,
      [order.table_id, OrderStatus.Pending, id]
    );
    const otherPending = Number(otherRows[0].cnt);
    if (otherPending === 0) {
      await conn.query('UPDATE dining_table SET status = 0 WHERE id = ?', [order.table_id]);
    }
  });

  return getOrderDetail(id);
}

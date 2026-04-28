import { RowDataPacket, ResultSetHeader } from 'mysql2';
import pool from '../config/db';
import { Dish, DishWithCategory, HttpError } from '../models/types';

export interface DishQuery {
  category_id?: number;
  status?: number;
  keyword?: string;
}

export async function listDishes(query: DishQuery = {}): Promise<DishWithCategory[]> {
  const where: string[] = [];
  const params: (string | number)[] = [];

  if (query.category_id !== undefined) {
    where.push('d.category_id = ?');
    params.push(query.category_id);
  }
  if (query.status !== undefined) {
    where.push('d.status = ?');
    params.push(query.status);
  }
  if (query.keyword) {
    where.push('d.name LIKE ?');
    params.push(`%${query.keyword}%`);
  }

  const whereSql = where.length > 0 ? `WHERE ${where.join(' AND ')}` : '';
  const sql = `
    SELECT d.id, d.category_id, d.name, d.price, d.image, d.description,
           d.status, d.created_at, d.updated_at, c.name AS category_name
    FROM dish d
    LEFT JOIN category c ON c.id = d.category_id
    ${whereSql}
    ORDER BY d.category_id ASC, d.id ASC
  `;
  const [rows] = await pool.query<(DishWithCategory & RowDataPacket)[]>(sql, params);
  return rows;
}

export async function getDish(id: number): Promise<DishWithCategory> {
  const [rows] = await pool.query<(DishWithCategory & RowDataPacket)[]>(
    `SELECT d.id, d.category_id, d.name, d.price, d.image, d.description,
            d.status, d.created_at, d.updated_at, c.name AS category_name
       FROM dish d
       LEFT JOIN category c ON c.id = d.category_id
      WHERE d.id = ?`,
    [id]
  );
  if (rows.length === 0) {
    throw new HttpError(404, `菜品 ${id} 不存在`);
  }
  return rows[0];
}

export interface DishInput {
  category_id: number;
  name: string;
  price: number;
  image?: string;
  description?: string;
  status?: number;
}

export async function createDish(input: DishInput): Promise<DishWithCategory> {
  const [result] = await pool.query<ResultSetHeader>(
    `INSERT INTO dish (category_id, name, price, image, description, status)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      input.category_id,
      input.name,
      input.price,
      input.image || '',
      input.description || '',
      input.status ?? 1
    ]
  );
  return getDish(result.insertId);
}

export async function updateDish(id: number, input: DishInput): Promise<DishWithCategory> {
  await getDish(id);
  await pool.query(
    `UPDATE dish
        SET category_id = ?, name = ?, price = ?, image = ?, description = ?, status = ?
      WHERE id = ?`,
    [
      input.category_id,
      input.name,
      input.price,
      input.image || '',
      input.description || '',
      input.status ?? 1,
      id
    ]
  );
  return getDish(id);
}

export async function deleteDish(id: number): Promise<void> {
  await getDish(id);

  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT COUNT(*) AS cnt FROM order_item WHERE dish_id = ?',
    [id]
  );
  const count = Number(rows[0].cnt);
  if (count > 0) {
    throw new HttpError(400, `该菜品已有订单记录，无法删除，可改为下架`);
  }

  await pool.query('DELETE FROM dish WHERE id = ?', [id]);
}

export async function setDishStatus(id: number, status: number): Promise<Dish> {
  await getDish(id);
  await pool.query('UPDATE dish SET status = ? WHERE id = ?', [status, id]);
  return getDish(id);
}

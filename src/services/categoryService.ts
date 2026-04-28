import { RowDataPacket, ResultSetHeader } from 'mysql2';
import pool from '../config/db';
import { Category, HttpError } from '../models/types';

export async function listCategories(): Promise<Category[]> {
  const [rows] = await pool.query<(Category & RowDataPacket)[]>(
    'SELECT id, name, sort, created_at, updated_at FROM category ORDER BY sort ASC, id ASC'
  );
  return rows;
}

export async function getCategory(id: number): Promise<Category> {
  const [rows] = await pool.query<(Category & RowDataPacket)[]>(
    'SELECT id, name, sort, created_at, updated_at FROM category WHERE id = ?',
    [id]
  );
  if (rows.length === 0) {
    throw new HttpError(404, `分类 ${id} 不存在`);
  }
  return rows[0];
}

export async function createCategory(name: string, sort: number): Promise<Category> {
  const [result] = await pool.query<ResultSetHeader>(
    'INSERT INTO category (name, sort) VALUES (?, ?)',
    [name, sort]
  );
  return getCategory(result.insertId);
}

export async function updateCategory(id: number, name: string, sort: number): Promise<Category> {
  await getCategory(id);
  await pool.query(
    'UPDATE category SET name = ?, sort = ? WHERE id = ?',
    [name, sort, id]
  );
  return getCategory(id);
}

export async function deleteCategory(id: number): Promise<void> {
  await getCategory(id);

  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT COUNT(*) AS cnt FROM dish WHERE category_id = ?',
    [id]
  );
  const count = Number(rows[0].cnt);
  if (count > 0) {
    throw new HttpError(400, `该分类下还有 ${count} 个菜品，无法删除`);
  }

  await pool.query('DELETE FROM category WHERE id = ?', [id]);
}

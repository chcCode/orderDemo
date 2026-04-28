import { RowDataPacket, ResultSetHeader } from 'mysql2';
import pool from '../config/db';
import { DiningTable, HttpError } from '../models/types';

export async function listTables(): Promise<DiningTable[]> {
  const [rows] = await pool.query<(DiningTable & RowDataPacket)[]>(
    'SELECT id, name, seats, status, created_at, updated_at FROM dining_table ORDER BY id ASC'
  );
  return rows;
}

export async function getTable(id: number): Promise<DiningTable> {
  const [rows] = await pool.query<(DiningTable & RowDataPacket)[]>(
    'SELECT id, name, seats, status, created_at, updated_at FROM dining_table WHERE id = ?',
    [id]
  );
  if (rows.length === 0) {
    throw new HttpError(404, `桌台 ${id} 不存在`);
  }
  return rows[0];
}

export async function createTable(name: string, seats: number): Promise<DiningTable> {
  const [result] = await pool.query<ResultSetHeader>(
    'INSERT INTO dining_table (name, seats, status) VALUES (?, ?, 0)',
    [name, seats]
  );
  return getTable(result.insertId);
}

export async function updateTable(id: number, name: string, seats: number): Promise<DiningTable> {
  await getTable(id);
  await pool.query(
    'UPDATE dining_table SET name = ?, seats = ? WHERE id = ?',
    [name, seats, id]
  );
  return getTable(id);
}

export async function deleteTable(id: number): Promise<void> {
  const table = await getTable(id);
  if (table.status === 1) {
    throw new HttpError(400, '该桌台正在就餐中，无法删除');
  }

  const [rows] = await pool.query<RowDataPacket[]>(
    'SELECT COUNT(*) AS cnt FROM orders WHERE table_id = ?',
    [id]
  );
  const count = Number(rows[0].cnt);
  if (count > 0) {
    throw new HttpError(400, `该桌台已有 ${count} 条订单记录，无法删除`);
  }

  await pool.query('DELETE FROM dining_table WHERE id = ?', [id]);
}

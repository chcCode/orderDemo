import { Request, Response } from 'express';
import * as tableService from '../services/tableService';
import { HttpError } from '../models/types';

function parseId(raw: string): number {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) {
    throw new HttpError(400, '无效的 ID');
  }
  return id;
}

export async function list(_req: Request, res: Response): Promise<void> {
  const data = await tableService.listTables();
  res.json({ code: 0, data });
}

export async function detail(req: Request, res: Response): Promise<void> {
  const id = parseId(req.params.id);
  const data = await tableService.getTable(id);
  res.json({ code: 0, data });
}

export async function create(req: Request, res: Response): Promise<void> {
  const name: string = (req.body.name || '').toString().trim();
  const seats: number = Number(req.body.seats || 4);
  if (!name) {
    throw new HttpError(400, '桌台名称不能为空');
  }
  if (!Number.isInteger(seats) || seats <= 0) {
    throw new HttpError(400, '座位数无效');
  }
  const data = await tableService.createTable(name, seats);
  res.status(201).json({ code: 0, data });
}

export async function update(req: Request, res: Response): Promise<void> {
  const id = parseId(req.params.id);
  const name: string = (req.body.name || '').toString().trim();
  const seats: number = Number(req.body.seats || 4);
  if (!name) {
    throw new HttpError(400, '桌台名称不能为空');
  }
  if (!Number.isInteger(seats) || seats <= 0) {
    throw new HttpError(400, '座位数无效');
  }
  const data = await tableService.updateTable(id, name, seats);
  res.json({ code: 0, data });
}

export async function remove(req: Request, res: Response): Promise<void> {
  const id = parseId(req.params.id);
  await tableService.deleteTable(id);
  res.json({ code: 0, message: '删除成功' });
}

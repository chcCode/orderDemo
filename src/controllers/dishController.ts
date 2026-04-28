import { Request, Response } from 'express';
import * as dishService from '../services/dishService';
import { HttpError } from '../models/types';

function parseId(raw: string): number {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) {
    throw new HttpError(400, '无效的 ID');
  }
  return id;
}

function parseDishInput(body: Record<string, unknown>): {
  category_id: number;
  name: string;
  price: number;
  image: string;
  description: string;
  status: number;
} {
  const category_id = Number(body.category_id);
  const name = (body.name || '').toString().trim();
  const price = Number(body.price);
  const image = (body.image || '').toString().trim();
  const description = (body.description || '').toString().trim();
  const status = body.status === undefined ? 1 : Number(body.status);

  if (!Number.isInteger(category_id) || category_id <= 0) {
    throw new HttpError(400, 'category_id 无效');
  }
  if (!name) {
    throw new HttpError(400, '菜品名称不能为空');
  }
  if (!Number.isFinite(price) || price < 0) {
    throw new HttpError(400, '价格无效');
  }
  return { category_id, name, price, image, description, status };
}

export async function list(req: Request, res: Response): Promise<void> {
  const query: dishService.DishQuery = {};
  if (req.query.category_id) {
    query.category_id = Number(req.query.category_id);
  }
  if (req.query.status !== undefined && req.query.status !== '') {
    query.status = Number(req.query.status);
  }
  if (req.query.keyword) {
    query.keyword = String(req.query.keyword);
  }
  const data = await dishService.listDishes(query);
  res.json({ code: 0, data });
}

export async function detail(req: Request, res: Response): Promise<void> {
  const id = parseId(req.params.id);
  const data = await dishService.getDish(id);
  res.json({ code: 0, data });
}

export async function create(req: Request, res: Response): Promise<void> {
  const input = parseDishInput(req.body);
  const data = await dishService.createDish(input);
  res.status(201).json({ code: 0, data });
}

export async function update(req: Request, res: Response): Promise<void> {
  const id = parseId(req.params.id);
  const input = parseDishInput(req.body);
  const data = await dishService.updateDish(id, input);
  res.json({ code: 0, data });
}

export async function remove(req: Request, res: Response): Promise<void> {
  const id = parseId(req.params.id);
  await dishService.deleteDish(id);
  res.json({ code: 0, message: '删除成功' });
}

export async function toggleStatus(req: Request, res: Response): Promise<void> {
  const id = parseId(req.params.id);
  const status = Number(req.body.status);
  if (status !== 0 && status !== 1) {
    throw new HttpError(400, 'status 必须为 0 或 1');
  }
  const data = await dishService.setDishStatus(id, status);
  res.json({ code: 0, data });
}

import { Request, Response } from 'express';
import * as categoryService from '../services/categoryService';
import { HttpError } from '../models/types';

function parseId(raw: string): number {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) {
    throw new HttpError(400, '无效的 ID');
  }
  return id;
}

export async function list(_req: Request, res: Response): Promise<void> {
  const data = await categoryService.listCategories();
  res.json({ code: 0, data });
}

export async function detail(req: Request, res: Response): Promise<void> {
  const id = parseId(req.params.id);
  const data = await categoryService.getCategory(id);
  res.json({ code: 0, data });
}

export async function create(req: Request, res: Response): Promise<void> {
  const name: string = (req.body.name || '').toString().trim();
  const sort: number = Number(req.body.sort || 0);
  if (!name) {
    throw new HttpError(400, '分类名称不能为空');
  }
  const data = await categoryService.createCategory(name, sort);
  res.status(201).json({ code: 0, data });
}

export async function update(req: Request, res: Response): Promise<void> {
  const id = parseId(req.params.id);
  const name: string = (req.body.name || '').toString().trim();
  const sort: number = Number(req.body.sort || 0);
  if (!name) {
    throw new HttpError(400, '分类名称不能为空');
  }
  const data = await categoryService.updateCategory(id, name, sort);
  res.json({ code: 0, data });
}

export async function remove(req: Request, res: Response): Promise<void> {
  const id = parseId(req.params.id);
  await categoryService.deleteCategory(id);
  res.json({ code: 0, message: '删除成功' });
}

import { Request, Response } from 'express';
import * as orderService from '../services/orderService';
import { CreateOrderInput, HttpError } from '../models/types';

function parseId(raw: string): number {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) {
    throw new HttpError(400, '无效的 ID');
  }
  return id;
}

export async function list(req: Request, res: Response): Promise<void> {
  const query: orderService.OrderQuery = {};
  if (req.query.status !== undefined && req.query.status !== '') {
    query.status = Number(req.query.status);
  }
  if (req.query.table_id) {
    query.table_id = Number(req.query.table_id);
  }
  if (req.query.date) {
    query.date = String(req.query.date);
  }
  const data = await orderService.listOrders(query);
  res.json({ code: 0, data });
}

export async function detail(req: Request, res: Response): Promise<void> {
  const id = parseId(req.params.id);
  const data = await orderService.getOrderDetail(id);
  res.json({ code: 0, data });
}

export async function create(req: Request, res: Response): Promise<void> {
  const body = req.body as Partial<CreateOrderInput>;
  const table_id = Number(body.table_id);
  if (!Number.isInteger(table_id) || table_id <= 0) {
    throw new HttpError(400, 'table_id 无效');
  }
  if (!Array.isArray(body.items) || body.items.length === 0) {
    throw new HttpError(400, '订单菜品不能为空');
  }
  const input: CreateOrderInput = {
    table_id,
    remark: (body.remark || '').toString(),
    items: body.items.map((it) => ({
      dish_id: Number(it.dish_id),
      quantity: Number(it.quantity),
      remark: (it.remark || '').toString()
    }))
  };
  const data = await orderService.createOrder(input);
  res.status(201).json({ code: 0, data });
}

export async function pay(req: Request, res: Response): Promise<void> {
  const id = parseId(req.params.id);
  const data = await orderService.payOrder(id);
  res.json({ code: 0, data });
}

export async function cancel(req: Request, res: Response): Promise<void> {
  const id = parseId(req.params.id);
  const data = await orderService.cancelOrder(id);
  res.json({ code: 0, data });
}

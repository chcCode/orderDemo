export interface Category {
  id: number;
  name: string;
  sort: number;
  created_at?: string;
  updated_at?: string;
}

export interface Dish {
  id: number;
  category_id: number;
  name: string;
  price: number;
  image: string;
  description: string;
  status: number;
  created_at?: string;
  updated_at?: string;
}

export interface DishWithCategory extends Dish {
  category_name: string;
}

export interface DiningTable {
  id: number;
  name: string;
  seats: number;
  status: number;
  created_at?: string;
  updated_at?: string;
}

export enum OrderStatus {
  Pending = 0,
  Paid = 1,
  Cancelled = 2
}

export interface Order {
  id: number;
  order_no: string;
  table_id: number;
  total_amount: number;
  status: OrderStatus;
  remark: string;
  created_at?: string;
  updated_at?: string;
  paid_at?: string | null;
}

export interface OrderItem {
  id: number;
  order_id: number;
  dish_id: number;
  dish_name: string;
  unit_price: number;
  quantity: number;
  subtotal: number;
  remark: string;
  created_at?: string;
}

export interface OrderDetail extends Order {
  table_name: string;
  items: OrderItem[];
}

export interface CreateOrderItemInput {
  dish_id: number;
  quantity: number;
  remark?: string;
}

export interface CreateOrderInput {
  table_id: number;
  remark?: string;
  items: CreateOrderItemInput[];
}

export class HttpError extends Error {
  public readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
    this.name = 'HttpError';
  }
}

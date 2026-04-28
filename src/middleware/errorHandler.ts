import { Request, Response, NextFunction } from 'express';
import { HttpError } from '../models/types';

export function notFoundHandler(req: Request, res: Response): void {
  res.status(404).json({ code: 404, message: `Not Found: ${req.method} ${req.originalUrl}` });
}

export function errorHandler(
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof HttpError) {
    res.status(err.status).json({ code: err.status, message: err.message });
    return;
  }

  console.error('[UnhandledError]', err);
  res.status(500).json({
    code: 500,
    message: err.message || 'Internal Server Error'
  });
}

/**
 * 包装 async controller，自动转发错误到 errorHandler。
 */
export function asyncHandler<T extends (req: Request, res: Response, next: NextFunction) => Promise<unknown>>(
  fn: T
): (req: Request, res: Response, next: NextFunction) => void {
  return (req, res, next) => {
    fn(req, res, next).catch(next);
  };
}

import { Request, Response } from 'express';
import { asyncHandler } from '../../../core/utils/asyncHandler.js';
import { TableOrderCreateService } from '../services/table-order.create.service.js';

const service = new TableOrderCreateService();

export function extractClientIp(req: Request): string {
  const xff = req.headers['x-forwarded-for'];
  const raw =
    (Array.isArray(xff) ? xff[0] : typeof xff === 'string' ? xff.split(',')[0] : '') ||
    (typeof req.headers['x-real-ip'] === 'string' ? req.headers['x-real-ip'] : '') ||
    req.ip ||
    req.socket?.remoteAddress ||
    '';
  const cleaned = raw.trim().replace(/^::ffff:/, '');
  return cleaned === '::1' ? '127.0.0.1' : cleaned;
}

export const createTableOrderController = asyncHandler(async (req: Request, res: Response) => {
  const customerIp = extractClientIp(req);
  const result = await service.execute({ ...req.body, customerIp });
  res.status(201).json({
    success: true,
    message: 'Gửi đơn hàng tại bàn thành công',
    data: result,
  });
});

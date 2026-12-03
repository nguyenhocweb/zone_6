import { Request, Response } from 'express';
import { asyncHandler } from '../../../core/utils/asyncHandler.js';
import { TableOrderReceiptsService } from '../services/table-order.receipts.service.js';
import { extractClientIp } from './table-order.create.controller.js';

const service = new TableOrderReceiptsService();

export const getMyTableReceiptsController = asyncHandler(async (req: Request, res: Response) => {
  const clientIp = extractClientIp(req);
  const deviceId = typeof req.query.deviceId === 'string' ? req.query.deviceId : undefined;
  const storeId = typeof req.query.storeId === 'string' ? req.query.storeId : undefined;

  const receipts = await service.execute({
    deviceId,
    customerIp: clientIp,
    storeId,
  });

  res.status(200).json({
    success: true,
    data: {
      clientIp,
      receipts,
    },
  });
});

import { Request, Response } from 'express';
import { asyncHandler } from '../../../../core/utils/asyncHandler.js';
import { AnalyticsGetService } from '../services/analytics.get.service.js';

const service = new AnalyticsGetService();

export const getChainAnalyticsOverviewController = asyncHandler(
  async (req: Request, res: Response) => {
    const days = req.query.days ? Number(req.query.days) : 30;
    const storeId = typeof req.query.storeId === 'string' ? req.query.storeId : undefined;

    const data = await service.execute({ days, storeId });

    res.status(200).json({
      success: true,
      data,
    });
  }
);

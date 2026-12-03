import { Response } from 'express';
import { asyncHandler } from '../../../core/utils/asyncHandler.js';
import { AuthenticatedRequest } from '../../../middlewares/auth.middleware.js';
import { OrderListAllService } from '../services/order.list-all.service.js';

const service = new OrderListAllService();

export const listAllOrdersController = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
  const user = req.user as any;
  const requestedStoreId = typeof req.query.store_id === 'string' ? req.query.store_id.trim() : '';

  let resolvedStoreId: string | string[] | undefined;

  if (user?.role === 'admin_he_thong') {
    if (requestedStoreId && requestedStoreId !== 'ALL') {
      resolvedStoreId = requestedStoreId;
    } else {
      resolvedStoreId = undefined; // Toàn chuỗi
    }
  } else if (user?.role === 'quan_ly') {
    const managed: string[] = Array.isArray(user.assigned_stores) && user.assigned_stores.length > 0
      ? user.assigned_stores.map((s: any) => String(s))
      : user.assigned_store_id
      ? [String(user.assigned_store_id)]
      : [];

    if (requestedStoreId && requestedStoreId !== 'ALL') {
      resolvedStoreId = managed.length === 0 || managed.includes(requestedStoreId)
        ? requestedStoreId
        : managed[0];
    } else {
      resolvedStoreId = managed.length > 0 ? managed : undefined;
    }
  } else {
    resolvedStoreId = user?.assigned_store_id || user?.store_id || requestedStoreId || undefined;
  }

  const result = await service.execute({
    store_id: resolvedStoreId,
    startDate: (req.query.startDate || req.query.from_date) as string,
    endDate: (req.query.endDate || req.query.to_date) as string,
    shift_id: req.query.shift_id as string,
    table_number: req.query.table_number as string,
    payment_status: req.query.payment_status as string,
    order_source: req.query.order_source as string,
    payment_method: req.query.payment_method as string,
    search: req.query.search as string,
    page: req.query.page ? parseInt(req.query.page as string, 10) : 1,
    limit: req.query.limit ? parseInt(req.query.limit as string, 10) : 20,
  });

  res.json({
    success: true,
    data: result,
  });
});

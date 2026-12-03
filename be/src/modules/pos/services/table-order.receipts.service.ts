import mongoose from 'mongoose';
import { OrderModel } from '../models/order.model.js';

export interface MyDeviceReceiptsInput {
  deviceId?: string;
  customerIp?: string;
  storeId?: string;
}

export class TableOrderReceiptsService {
  /**
   * Lấy danh sách hóa đơn gọi món tại bàn trong 24h qua theo deviceId hoặc IP máy khách
   */
  async execute(input: MyDeviceReceiptsInput) {
    const matchOr: Array<Record<string, any>> = [];
    if (input.deviceId?.trim()) {
      matchOr.push({ device_id: input.deviceId.trim() });
    }
    if (input.customerIp?.trim()) {
      matchOr.push({ customer_ip: input.customerIp.trim() });
    }

    if (matchOr.length === 0) {
      return [];
    }

    const since = new Date(Date.now() - 24 * 60 * 60 * 1000);
    const filter: Record<string, any> = {
      order_source: 'CUSTOMER_TABLE_QR',
      created_at: { $gte: since },
      $or: matchOr,
    };

    if (input.storeId && mongoose.Types.ObjectId.isValid(input.storeId)) {
      filter.store_id = new mongoose.Types.ObjectId(input.storeId);
    }

    return OrderModel.find(filter)
      .sort({ created_at: -1 })
      .limit(20)
      .lean()
      .exec();
  }
}

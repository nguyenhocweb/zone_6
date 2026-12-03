import mongoose from 'mongoose';
import { StoreConfigModel } from '../../store-config/models/store-config.model.js';
import { OrderModel } from '../../../pos/models/order.model.js';
import { MaterialModel } from '../../../pho_ca_vat_lieu/material/models/material.model.js';
import { PurchaseOrderModel } from '../../../quan_ly/purchase_order/models/purchase-order.model.js';
import { UserModel } from '../../../quan_ly/staff/models/user.model.js';
import { StoreReviewModel } from '../../../reviews/models/store-review.model.js';

export interface AnalyticsQueryRange {
  startDate: Date;
  endDate: Date;
  storeId?: string;
}

export class AnalyticsGetRepository {
  async fetchRawChainData(range: AnalyticsQueryRange) {
    const storeObjectId =
      range.storeId && mongoose.Types.ObjectId.isValid(range.storeId)
        ? new mongoose.Types.ObjectId(range.storeId)
        : null;

    const orderFilter: Record<string, any> = {
      created_at: { $gte: range.startDate, $lte: range.endDate },
    };
    if (storeObjectId) {
      orderFilter.store_id = storeObjectId;
    }

    const materialFilter: Record<string, any> = { is_active: true };
    if (storeObjectId) {
      materialFilter.store_id = storeObjectId;
    }

    const poFilter: Record<string, any> = {
      created_at: { $gte: range.startDate, $lte: range.endDate },
    };
    if (storeObjectId) {
      poFilter['items.target_store_id'] = storeObjectId;
    }

    const reviewFilter: Record<string, any> = { status: 'PUBLISHED' };
    if (storeObjectId) {
      reviewFilter.store_id = storeObjectId;
    }

    const [stores, orders, materials, purchaseOrders, users, reviews] = await Promise.all([
      StoreConfigModel.find({ is_active: true })
        .select('_id store_name store_code address')
        .lean()
        .exec(),
      OrderModel.find(orderFilter)
        .select(
          'store_id final_amount total_amount discount_amount vat_amount payment_method payment_status order_source items created_at'
        )
        .lean()
        .exec(),
      MaterialModel.find(materialFilter)
        .select('store_id category quantity_in_stock min_threshold cost_per_unit')
        .lean()
        .exec(),
      PurchaseOrderModel.find(poFilter)
        .select('status total_estimated_cost items created_at')
        .lean()
        .exec(),
      UserModel.find({ is_active: true })
        .select('role assigned_store_id')
        .lean()
        .exec(),
      StoreReviewModel.find(reviewFilter)
        .select('store_id rating created_at')
        .lean()
        .exec(),
    ]);

    return {
      stores,
      orders,
      materials,
      purchaseOrders,
      users,
      reviews,
    };
  }
}

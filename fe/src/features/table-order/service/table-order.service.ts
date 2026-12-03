import axiosClient from '@/core/api/axios-instance';
import { TableVerifyResponse, CreateTableOrderDto, TableOrderResult } from '../type/table-order.type';

export interface IPublicStoreTables {
  id: string;
  name: string;
  code?: string;
  address: string;
  tables: Array<{
    id: string;
    tableNumber: string;
    zoneName: string;
    status: string;
    qrToken: string;
  }>;
}

function mapOrderResult(d: any): TableOrderResult {
  return {
    id: d._id || d.id || '',
    orderCode: d.order_code || d.orderCode || '',
    tableNumber: d.table_number || d.tableNumber || '',
    customerName: d.customer_name || d.customerName || '',
    customerPhone: d.customer_phone || d.customerPhone || '',
    deviceName: d.device_name || d.deviceName || '',
    customerIp: d.customer_ip || d.customerIp || '',
    items: Array.isArray(d.items)
      ? d.items.map((it: any) => ({
          name: it.name,
          quantity: Number(it.quantity || 1),
          unitPrice: Number(it.unitPrice || it.unit_price || 0),
          subtotal: Number(it.subtotal || 0),
          toppings: it.toppings || [],
          notes: it.notes || '',
        }))
      : [],
    totalAmount: Number(d.total_amount ?? d.totalAmount ?? 0),
    discountAmount: Number(d.discount_amount ?? d.discountAmount ?? 0),
    vatRate: Number(d.vat_rate ?? d.vatRate ?? 0),
    vatAmount: Number(d.vat_amount ?? d.vatAmount ?? 0),
    finalAmount: Number(d.final_amount ?? d.finalAmount ?? 0),
    paymentMethod: d.payment_method || d.paymentMethod || 'VIETQR',
    paymentStatus: d.payment_status || d.paymentStatus || 'PENDING',
    orderStatus: d.order_status || d.orderStatus || 'PENDING',
    payosOrderCode: d.payos_order_code ?? d.payosOrderCode,
    payosQrCode: d.payos_qr_code ?? d.payosQrCode,
    payosCheckoutUrl: d.payos_checkout_url ?? d.payosCheckoutUrl,
    paidAt: d.paid_at || d.paidAt || undefined,
    createdAt: d.created_at || d.createdAt || new Date().toISOString(),
  };
}

export const tableOrderService = {
  async getPublicStoresAndTables(): Promise<IPublicStoreTables[]> {
    try {
      const res = await axiosClient.get('/api/v1/pos/table-order/public-tables');
      return res.data.data || [];
    } catch {
      return [];
    }
  },

  async verifyTable(
    token: string,
    lat?: number,
    lng?: number
  ): Promise<TableVerifyResponse> {
    const params: Record<string, string | number> = { token };
    if (lat !== undefined && lng !== undefined) {
      params.lat = lat;
      params.lng = lng;
    }
    const res = await axiosClient.get('/api/v1/pos/table-order/verify', { params });
    return res.data.data;
  },

  async getCategories(): Promise<any[]> {
    try {
      const res = await axiosClient.get('/api/v1/recipes/categories');
      const data = res.data?.data;
      if (Array.isArray(data)) return data;
      if (data && Array.isArray(data.categories)) return data.categories;
      return [];
    } catch {
      return [];
    }
  },

  async getMenu(storeId?: string): Promise<any[]> {
    try {
      const params: Record<string, any> = {
        type: 'customer_product',
        is_active: true,
      };
      if (storeId) params.store_id = storeId;
      const res = await axiosClient.get('/api/v1/recipes', { params });
      const data = res.data?.data;
      if (Array.isArray(data)) return data;
      if (data && Array.isArray(data.recipes)) return data.recipes;
      return [];
    } catch {
      return [];
    }
  },

  async getToppings(storeId?: string): Promise<any[]> {
    try {
      const params = storeId ? { store_id: storeId, is_active: true } : { is_active: true };
      const res = await axiosClient.get('/api/v1/sellable-toppings', { params });
      const data = res.data?.data;
      if (Array.isArray(data)) return data;
      if (data && Array.isArray(data.items)) return data.items;
      return [];
    } catch {
      return [];
    }
  },

  async submitOrder(payload: CreateTableOrderDto): Promise<TableOrderResult> {
    const res = await axiosClient.post('/api/v1/pos/table-order/submit', payload);
    return mapOrderResult(res.data?.data || {});
  },

  async getOrderStatus(orderCode: string): Promise<{
    paymentStatus?: string;
    finalAmount?: number;
    paidAt?: string;
    customerIp?: string;
    deviceName?: string;
    isExpired?: boolean;
    voidReason?: string;
  } | null> {
    try {
      const res = await axiosClient.get(`/api/v1/pos/order-status/${encodeURIComponent(orderCode)}`);
      return res.data?.data || null;
    } catch {
      return null;
    }
  },

  async getMyReceipts(
    deviceId: string,
    storeId?: string
  ): Promise<{ clientIp: string; receipts: TableOrderResult[] }> {
    try {
      const params: Record<string, string> = {};
      if (deviceId) params.deviceId = deviceId;
      if (storeId) params.storeId = storeId;
      const res = await axiosClient.get('/api/v1/pos/table-order/my-receipts', { params });
      const d = res.data?.data || {};
      const list = Array.isArray(d.receipts) ? d.receipts.map(mapOrderResult) : [];
      return {
        clientIp: d.clientIp || '',
        receipts: list,
      };
    } catch {
      return { clientIp: '', receipts: [] };
    }
  },
};

import { TableRepository } from '../../admin_he_thong/table/repositories/table.repository.js';
import { StoreConfigModel } from '../../admin_he_thong/store-config/models/store-config.model.js';
import { OrderModel, IOrder, IOrderItem } from '../models/order.model.js';
import { calculateDistanceMeters } from '../../../core/utils/geofence.js';
import { BadRequestError, ForbiddenError, NotFoundError } from '../../../core/errors.js';
import { emitPosEvent } from '../socket/pos.socket.js';
import { emitTableEvent } from '../../admin_he_thong/table/socket/table.socket.js';
import { dispatchRoleNotifications } from '../../shared/notifications/services/notification.dispatcher.js';
import { PayOSPaymentService } from '../../admin_he_thong/payos/services/payos-payment.service.js';
import { calculateOrderVatForStore } from '../utils/vat-calculator.util.js';

export interface CreateTableOrderPayload {
  token: string;
  customerLat: number;
  customerLng: number;
  customerName?: string;
  customerPhone?: string;
  deviceId?: string;
  deviceName?: string;
  customerIp?: string;
  items: Array<{
    recipeId: string;
    name: string;
    quantity: number;
    unitPrice: number;
    subtotal: number;
    toppings?: Array<{ name: string; price: number }>;
    notes?: string;
  }>;
  totalAmount: number;
  discountAmount?: number;
  finalAmount: number;
  paymentMethod: 'VIETQR' | 'CASH';
}

export class TableOrderCreateService {
  private tableRepo: TableRepository;

  constructor() {
    this.tableRepo = new TableRepository();
  }

  async execute(dto: CreateTableOrderPayload): Promise<IOrder> {
    const table = await this.tableRepo.findByToken(dto.token);
    if (!table || !table.is_active) {
      throw new NotFoundError('Mã QR bàn không hợp lệ hoặc đã bị khóa!');
    }

    const storeConfig = await StoreConfigModel.findById(table.store_id).exec();
    if (!storeConfig || !storeConfig.is_active) {
      throw new NotFoundError('Không tìm thấy thông tin cơ sở của bàn này!');
    }

    if (storeConfig.ordering_mode === 'STAFF_ONLY') {
      throw new ForbiddenError('Cơ sở hiện chỉ phục vụ gọi món tại quầy thông qua nhân viên!');
    }

    // Kiểm tra định vị GPS Geofence
    const allowedRadius = storeConfig.table_geofence_radius_meters || 30;
    const isStrict = storeConfig.is_table_geofence_strict ?? true;
    const distanceMeters = calculateDistanceMeters(
      dto.customerLat,
      dto.customerLng,
      storeConfig.latitude,
      storeConfig.longitude
    );

    if (isStrict && distanceMeters > allowedRadius) {
      throw new ForbiddenError(
        `Định vị của bạn cách quán ${distanceMeters}m (vượt quá bán kính cho phép ${allowedRadius}m). Vui lòng có mặt tại quán để đặt món!`
      );
    }

    if (!dto.items || dto.items.length === 0) {
      throw new BadRequestError('Giỏ hàng chưa có món nào!');
    }

    // Sinh mã đơn hàng tuần tự
    const storeCode = storeConfig.store_code || 'CS';
    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
    const countToday = await OrderModel.countDocuments({
      store_id: table.store_id,
      created_at: {
        $gte: new Date(now.getFullYear(), now.getMonth(), now.getDate()),
      },
    });
    const seq = String(countToday + 1).padStart(4, '0');
    const orderCode = `Z6-${storeCode}-${dateStr}-${seq}`;

    // Tính thuế VAT theo cấu hình chi nhánh & ca hiện tại
    const discountAmount = Number(dto.discountAmount || 0);
    const taxableAmount = Math.max(0, Number(dto.totalAmount || 0) - discountAmount);
    const { vatRate, vatAmount } = await calculateOrderVatForStore({
      storeDoc: storeConfig as any,
      taxableAmount,
    });
    const calculatedFinalAmount = taxableAmount + vatAmount;

    // Với phương thức VietQR: Đăng ký Payment Request trên PayOS để bắt Webhook / Polling chính xác
    let payosData: any = null;
    const effectivePaymentMethod = dto.paymentMethod || 'VIETQR';
    if (effectivePaymentMethod === 'VIETQR') {
      try {
        const payosPaymentService = new PayOSPaymentService();
        const numericOrderCode = Number(Date.now().toString().slice(-9));
        const cleanDesc = `Z6 ${seq}`;
        payosData = await payosPaymentService.createPaymentLink({
          orderCode: numericOrderCode,
          amount: calculatedFinalAmount,
          description: cleanDesc,
          expiredAt: Math.floor(Date.now() / 1000) + 600,
        });
      } catch {
        // Dự phòng nếu lỗi mạng hoặc chưa cấu hình PayOS
      }
    }

    const formattedItems: IOrderItem[] = dto.items.map((it) => ({
      recipeId: it.recipeId,
      name: it.name,
      quantity: it.quantity,
      unitPrice: it.unitPrice,
      subtotal: it.subtotal,
      toppings: it.toppings || [],
      notes: it.notes || '',
      addedById: 'CUSTOMER',
      addedByName: `Khách Bàn ${table.table_number}`,
    }));

    const order = await OrderModel.create({
      store_id: table.store_id,
      order_code: orderCode,
      table_id: table._id,
      table_number: table.table_number,
      customer_name: dto.customerName || `Khách Bàn ${table.table_number}`,
      customer_phone: dto.customerPhone || null,
      device_id: dto.deviceId || null,
      device_name: dto.deviceName || null,
      customer_ip: dto.customerIp || null,
      order_source: 'CUSTOMER_TABLE_QR',
      customer_lat: dto.customerLat,
      customer_lng: dto.customerLng,
      distance_meters: distanceMeters,
      items: formattedItems,
      total_amount: dto.totalAmount,
      discount_amount: discountAmount,
      vat_rate: vatRate,
      vat_amount: vatAmount,
      final_amount: calculatedFinalAmount,
      payment_method: effectivePaymentMethod,
      payment_status: 'PENDING',
      payos_order_code: payosData?.orderCode,
      payos_payment_link_id: payosData?.paymentLinkId,
      payos_qr_code: payosData?.qrCode,
      payos_checkout_url: payosData?.checkoutUrl,
      created_by_name: `Khách Bàn ${table.table_number} (QR)`,
    });

    // Cập nhật trạng thái bàn sang OCCUPIED
    const updatedTable = await this.tableRepo.update(table._id.toString(), { status: 'OCCUPIED' });

    // Phát sự kiện Socket.io cập nhật sơ đồ bàn thời gian thực
    emitTableEvent(table.store_id.toString(), 'table:updated', {
      table: updatedTable,
      actionUser: { name: `Khách Bàn ${table.table_number} (Tự gọi món)` },
    });

    // Phát sự kiện Socket.io báo động tới toàn bộ nhân viên ca trực
    emitPosEvent(table.store_id.toString(), 'pos:new_table_order', {
      orderId: order._id.toString(),
      orderCode: order.order_code,
      tableNumber: table.table_number,
      customerName: order.customer_name,
      customerPhone: order.customer_phone,
      deviceName: order.device_name,
      distanceMeters,
      finalAmount: order.final_amount,
      itemsCount: order.items.length,
      createdAt: order.created_at,
    });

    void dispatchRoleNotifications({
      roles: ['nhan_vien', 'truong_ca', 'quan_ly', 'admin_he_thong'],
      code: `TABLE_ORDER:${order._id.toString()}`,
      type: 'TABLE_ORDER_ALERT',
      severity: 'high',
      title: `🛎️ Đơn gọi món tại Bàn ${table.table_number}: #${order.order_code}`,
      message: `Khách ${order.customer_name || 'tại bàn'} vừa đặt ${order.items.length} món (${order.final_amount.toLocaleString('vi-VN')}đ). Vui lòng xác nhận và pha chế.`,
    });

    return order;
  }
}

import { TableOrderResult, TableStoreInfo } from '../type/table-order.type';

/**
 * Tạo và tải xuống ảnh hóa đơn thanh toán định dạng PNG ngay trên trình duyệt
 */
export function downloadOrderReceiptPng(
  order: TableOrderResult,
  storeInfo?: TableStoreInfo
): boolean {
  if (typeof document === 'undefined') return false;

  const items = order.items || [];
  const width = 720;
  const lineHeight = 30;
  const extraRows = items.reduce((acc, it) => {
    let lines = 1;
    if (it.toppings && it.toppings.length > 0) lines += 1;
    if (it.notes) lines += 1;
    return acc + lines;
  }, 0);
  const height = 560 + Math.max(1, extraRows) * lineHeight;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  // Nền giấy hóa đơn sáng sạch
  ctx.fillStyle = '#fcfaf5';
  ctx.fillRect(0, 0, width, height);

  // Viền vàng thương hiệu
  ctx.strokeStyle = '#d4af37';
  ctx.lineWidth = 4;
  ctx.strokeRect(18, 18, width - 36, height - 36);

  let y = 68;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1c1917';
  ctx.font = 'bold 28px sans-serif';
  ctx.fillText(storeInfo?.storeName || 'GO CÀ PHÊ (GP)', width / 2, y);

  y += 28;
  ctx.fillStyle = '#57534e';
  ctx.font = '15px sans-serif';
  if (storeInfo?.address) {
    ctx.fillText(storeInfo.address, width / 2, y);
    y += 24;
  }

  ctx.fillStyle = '#047857';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('HÓA ĐƠN THANH TOÁN (ĐÃ XÁC NHẬN)', width / 2, y + 6);
  y += 28;

  // Đường kẻ phân cách
  ctx.strokeStyle = '#d6d3d1';
  ctx.lineWidth = 1;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(48, y);
  ctx.lineTo(width - 48, y);
  ctx.stroke();
  ctx.setLineDash([]);

  y += 32;
  ctx.textAlign = 'left';
  ctx.font = '16px sans-serif';
  const metaRows: Array<[string, string]> = [
    ['Mã đơn:', order.orderCode],
    ['Bàn:', order.tableNumber || 'Tại bàn'],
    ['Khách hàng:', order.customerName || 'Khách tại bàn'],
    ['Phương thức:', order.paymentMethod === 'CASH' ? 'Tiền mặt tại quầy' : 'VietQR / PayOS'],
    [
      'Thời gian:',
      new Date(order.paidAt || order.createdAt).toLocaleString('vi-VN'),
    ],
    [
      'Thiết bị / IP:',
      `${order.deviceName || 'Trình duyệt'} • ${order.customerIp || 'N/A'}`,
    ],
  ];

  for (const [label, val] of metaRows) {
    ctx.fillStyle = '#78716c';
    ctx.fillText(label, 52, y);
    ctx.fillStyle = '#1c1917';
    ctx.textAlign = 'right';
    ctx.fillText(val, width - 52, y);
    ctx.textAlign = 'left';
    y += 26;
  }

  y += 8;
  ctx.strokeStyle = '#d6d3d1';
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(48, y);
  ctx.lineTo(width - 48, y);
  ctx.stroke();
  ctx.setLineDash([]);
  y += 28;

  // Tiêu đề cột món
  ctx.fillStyle = '#57534e';
  ctx.font = 'bold 15px sans-serif';
  ctx.fillText('MÓN ĐÃ ĐẶT', 52, y);
  ctx.textAlign = 'right';
  ctx.fillText('THÀNH TIỀN', width - 52, y);
  ctx.textAlign = 'left';
  y += 26;

  for (const it of items) {
    ctx.fillStyle = '#1c1917';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText(`${it.quantity}x ${it.name}`, 52, y);
    ctx.textAlign = 'right';
    ctx.fillText(`${Number(it.subtotal || 0).toLocaleString('vi-VN')} đ`, width - 52, y);
    ctx.textAlign = 'left';
    y += 24;

    if (it.toppings && it.toppings.length > 0) {
      ctx.fillStyle = '#78716c';
      ctx.font = '13px sans-serif';
      const topText = it.toppings.map((t) => `+ ${t.name}`).join(', ');
      ctx.fillText(`   ${topText}`, 52, y);
      y += 20;
    }
    if (it.notes) {
      ctx.fillStyle = '#78716c';
      ctx.font = 'italic 13px sans-serif';
      ctx.fillText(`   Ghi chú: ${it.notes}`, 52, y);
      y += 20;
    }
  }

  y += 10;
  ctx.strokeStyle = '#1c1917';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(48, y);
  ctx.lineTo(width - 48, y);
  ctx.stroke();
  y += 36;

  ctx.fillStyle = '#1c1917';
  ctx.font = 'bold 20px sans-serif';
  ctx.fillText('TỔNG THANH TOÁN:', 52, y);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#b45309';
  ctx.font = 'bold 24px monospace';
  ctx.fillText(`${Number(order.finalAmount || 0).toLocaleString('vi-VN')} đ`, width - 52, y);

  y += 42;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#78716c';
  ctx.font = '14px sans-serif';
  ctx.fillText('Cảm ơn quý khách đã ghé Go Cà Phê! Hẹn gặp lại.', width / 2, y);

  const link = document.createElement('a');
  link.download = `HoaDon-${order.orderCode || 'GoCaPhe'}.png`;
  link.href = canvas.toDataURL('image/png');
  link.click();
  return true;
}

import 'dotenv/config';
import crypto from 'crypto';
import mongoose from 'mongoose';
import { StoreConfigModel } from '../src/modules/admin_he_thong/store-config/models/store-config.model.js';
import {
  ShiftConfigModel,
  DEFAULT_ZONE6_SHIFTS,
} from '../src/modules/pho_ca_lam_lich/scheduling/models/shift-config.model.js';
import { TableZoneModel } from '../src/modules/admin_he_thong/table/models/table-zone.model.js';
import { TableModel } from '../src/modules/admin_he_thong/table/models/table.model.js';
import { UserModel } from '../src/modules/quan_ly/staff/models/user.model.js';
import { MaterialModel } from '../src/modules/pho_ca_vat_lieu/material/models/material.model.js';
import { OrderModel } from '../src/modules/pos/models/order.model.js';
import { StoreReviewModel } from '../src/modules/reviews/models/store-review.model.js';

const NEW_STORES = [
  {
    store_name: 'Go Cà Phê - Cơ Sở Hải Châu',
    store_code: 'GP-HC02',
    address: '118 Bạch Đằng, Hải Châu, Đà Nẵng',
    phone: '0905222002',
    image_url:
      'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=900&q=85',
    latitude: 16.0678,
    longitude: 108.2244,
    ordering_mode: 'HYBRID' as const,
    vat_enabled: true,
    vat_rate: 8,
    is_active: true,
  },
  {
    store_name: 'Go Cà Phê - Cơ Sở Sơn Trà',
    store_code: 'GP-ST03',
    address: '45 Võ Nguyên Giáp, Sơn Trà, Đà Nẵng',
    phone: '0905333003',
    image_url:
      'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=900&q=85',
    latitude: 16.0612,
    longitude: 108.2465,
    ordering_mode: 'HYBRID' as const,
    vat_enabled: true,
    vat_rate: 8,
    is_active: true,
  },
];

const SAMPLE_DRINKS = [
  { name: 'Cà Phê Muối Cố Đô', price: 29000 },
  { name: 'Trà Dâu Tây Tươi', price: 35000 },
  { name: 'Trà Đào Cam Sả Tươi', price: 32000 },
  { name: 'Bạc Xỉu Kem Muối', price: 34000 },
];

const MATERIAL_TEMPLATES = [
  {
    suffix: 'CF-HAT',
    name: 'Cà phê hạt rang mộc Arabica/Robusta',
    category: 'ingredient',
    unit: 'Gram',
    cost_per_unit: 320,
    quantity_in_stock: 15000,
    min_threshold: 3000,
  },
  {
    suffix: 'SUA-DAC',
    name: 'Sữa đặc Ngôi Sao Phương Nam',
    category: 'ingredient',
    unit: 'Ml',
    cost_per_unit: 45,
    quantity_in_stock: 12000,
    min_threshold: 2500,
  },
  {
    suffix: 'TRA-DEN',
    name: 'Trà đen đặc biệt ủ cốt',
    category: 'ingredient',
    unit: 'Gram',
    cost_per_unit: 280,
    quantity_in_stock: 800,
    min_threshold: 1200, // Cố tình để dưới ngưỡng để test cảnh báo kho thấp
  },
  {
    suffix: 'DAO-NGAM',
    name: 'Đào ngâm miếng đóng hộp',
    category: 'topping',
    unit: 'Gram',
    cost_per_unit: 120,
    quantity_in_stock: 4500,
    min_threshold: 1000,
  },
  {
    suffix: 'LY-PP500',
    name: 'Ly nhựa PP 500ml (Size M)',
    category: 'packaging',
    unit: 'Cái',
    cost_per_unit: 450,
    quantity_in_stock: 600,
    min_threshold: 150,
  },
  {
    suffix: 'LY-HOT350',
    name: 'Ly giấy nóng 2 lớp 350ml',
    category: 'packaging',
    unit: 'Cái',
    cost_per_unit: 650,
    quantity_in_stock: 90,
    min_threshold: 120, // Dưới ngưỡng an toàn
  },
];

async function ensureStoreData(store: any, storeIdx: number) {
  const sid = store._id.toString();
  const code = store.store_code || `GP-0${storeIdx + 1}`;
  console.log(`\n=== Đồng bộ dữ liệu cho cơ sở: ${store.store_name} (${code}) ===`);

  // 1. Ca làm việc (4 ca chuẩn theo store_id)
  const existingShifts = await ShiftConfigModel.countDocuments({ store_id: sid });
  if (existingShifts === 0) {
    for (const sh of DEFAULT_ZONE6_SHIFTS) {
      await ShiftConfigModel.create({
        ...sh,
        store_id: sid,
        is_active: sh.shift_code === 'CA_KHUYA' ? storeIdx === 0 : true,
      });
    }
    console.log(`  + Đã tạo 4 ca làm việc cho ${code}`);
  }

  // 2. Khu vực & Bàn QR (2 khu vực, 6 bàn)
  const zones = ['Tầng 1', 'Sân Vườn'];
  for (let zIdx = 0; zIdx < zones.length; zIdx++) {
    await TableZoneModel.findOneAndUpdate(
      { store_id: store._id, name: zones[zIdx] },
      { $setOnInsert: { store_id: store._id, name: zones[zIdx], order: zIdx + 1, is_active: true } },
      { upsert: true }
    );
  }

  const existingTables = await TableModel.countDocuments({ store_id: store._id });
  if (existingTables === 0) {
    for (let t = 1; t <= 6; t++) {
      const tableNum = `Bàn ${String(t).padStart(2, '0')}`;
      await TableModel.create({
        store_id: store._id,
        table_number: tableNum,
        zone_name: t <= 4 ? 'Tầng 1' : 'Sân Vườn',
        capacity: t % 2 === 0 ? 4 : 2,
        qr_token: crypto.randomBytes(12).toString('hex'),
        status: 'AVAILABLE',
        is_active: true,
      });
    }
    console.log(`  + Đã tạo 6 bàn QR cho ${code}`);
  }

  // 3. Nhân sự chi nhánh (nếu chưa có nhân sự riêng ở cơ sở này)
  const existingStaff = await UserModel.countDocuments({ assigned_store_id: store._id });
  if (existingStaff === 0) {
    const slug = code.toLowerCase().replace(/[^a-z0-9]/g, '');
    const staffSeeds = [
      {
        user_code: `${code}-TC`,
        name: `Trưởng Ca ${store.store_name.replace('Go Cà Phê - ', '')}`,
        email: `truongca.${slug}@gocaphe.vn`,
        role: 'truong_ca',
        hourly_rate: 28000,
      },
      {
        user_code: `${code}-PCL`,
        name: `Phó Ca Lịch ${code}`,
        email: `phocalich.${slug}@gocaphe.vn`,
        role: 'pho_ca_lam_lich',
        hourly_rate: 24000,
      },
      {
        user_code: `${code}-PCV`,
        name: `Phó Ca Kho ${code}`,
        email: `phocakho.${slug}@gocaphe.vn`,
        role: 'pho_ca_vat_lieu',
        hourly_rate: 24000,
      },
      {
        user_code: `${code}-NV1`,
        name: `Barista Minh Tuấn (${code})`,
        email: `nv1.${slug}@gocaphe.vn`,
        role: 'nhan_vien',
        hourly_rate: 20000,
      },
      {
        user_code: `${code}-NV2`,
        name: `Phục Vụ Thảo Nhi (${code})`,
        email: `nv2.${slug}@gocaphe.vn`,
        role: 'nhan_vien',
        hourly_rate: 19000,
      },
    ];

    for (const st of staffSeeds) {
      await UserModel.findOneAndUpdate(
        { email: st.email },
        {
          $setOnInsert: {
            ...st,
            qr_code: `QR-${st.user_code}`,
            password: '123456',
            assigned_store_id: store._id,
            assigned_stores: [],
            is_active: true,
          },
        },
        { upsert: true }
      );
    }
    console.log(`  + Đã tạo ${staffSeeds.length} nhân sự cho ${code}`);
  }

  // 4. Kho vật liệu riêng cho cơ sở
  const existingMaterials = await MaterialModel.countDocuments({ store_id: store._id });
  if (existingMaterials === 0) {
    for (const m of MATERIAL_TEMPLATES) {
      const matCode = `${m.suffix}-${code}`;
      await MaterialModel.findOneAndUpdate(
        { code: matCode },
        {
          $setOnInsert: {
            store_id: store._id,
            name: m.name,
            code: matCode,
            category: m.category,
            unit: m.unit,
            cost_per_unit: m.cost_per_unit,
            quantity_in_stock: m.quantity_in_stock,
            min_threshold: m.min_threshold,
            is_active: true,
          },
        },
        { upsert: true }
      );
    }
    console.log(`  + Đã tạo ${MATERIAL_TEMPLATES.length} vật liệu kho cho ${code}`);
  }

  // 5. Đơn hàng mẫu 14 ngày gần nhất (để Dashboard Admin có dữ liệu đối chiếu thật)
  const existingOrders = await OrderModel.countDocuments({
    store_id: store._id,
    payment_status: 'COMPLETED',
  });
  if (existingOrders < 5) {
    const orderCountToCreate = 12;
    for (let i = 0; i < orderCountToCreate; i++) {
      const daysAgo = i % 10;
      const createdAt = new Date();
      createdAt.setDate(createdAt.getDate() - daysAgo);
      createdAt.setHours(9 + (i % 11), (i * 13) % 60, 0, 0);

      const drink1 = SAMPLE_DRINKS[i % SAMPLE_DRINKS.length];
      const drink2 = SAMPLE_DRINKS[(i + 1) % SAMPLE_DRINKS.length];
      const qty1 = (i % 2) + 1;
      const qty2 = i % 3 === 0 ? 1 : 0;

      const items: any[] = [
        {
          recipeId: `seed-${i}-1`,
          name: drink1.name,
          quantity: qty1,
          unitPrice: drink1.price,
          subtotal: drink1.price * qty1,
          toppings: [],
          notes: '',
          addedById: 'SEED',
          addedByName: 'Hệ Thống Seed',
        },
      ];
      if (qty2 > 0) {
        items.push({
          recipeId: `seed-${i}-2`,
          name: drink2.name,
          quantity: qty2,
          unitPrice: drink2.price,
          subtotal: drink2.price * qty2,
          toppings: [],
          notes: '',
          addedById: 'SEED',
          addedByName: 'Hệ Thống Seed',
        });
      }

      const totalAmount = items.reduce((s, it) => s + it.subtotal, 0);
      const orderCode = `GP-${code}-SEED-${String(i + 1).padStart(3, '0')}`;

      await OrderModel.findOneAndUpdate(
        { order_code: orderCode },
        {
          $setOnInsert: {
            store_id: store._id,
            order_code: orderCode,
            table_number: i % 2 === 0 ? `Bàn 0${(i % 5) + 1}` : 'Mang về',
            customer_name: i % 2 === 0 ? 'Khách tại bàn' : 'Khách lẻ',
            order_source: i % 3 === 0 ? 'CUSTOMER_TABLE_QR' : 'STAFF_POS',
            items,
            total_amount: totalAmount,
            discount_amount: 0,
            vat_rate: 0,
            vat_amount: 0,
            final_amount: totalAmount,
            payment_method: i % 2 === 0 ? 'VIETQR' : 'CASH',
            payment_status: 'COMPLETED',
            created_by_name: `Thu Ngân ${code}`,
            paid_by_name: i % 2 === 0 ? 'PayOS VietQR' : `Thu Ngân ${code}`,
            paid_at: createdAt,
            created_at: createdAt,
          },
        },
        { upsert: true, timestamps: false }
      );
    }
    console.log(`  + Đã tạo ${orderCountToCreate} đơn hàng hoàn tất cho ${code}`);
  }

  // 6. Đánh giá khách hàng cho chi nhánh
  const existingReviews = await StoreReviewModel.countDocuments({ store_id: store._id });
  if (existingReviews === 0) {
    const sampleReviews = [
      {
        reviewer_name: 'Thanh Hà',
        rating: 5,
        tags: ['Không gian yên tĩnh', 'Đồ uống ngon'],
        comment: `Không gian tại ${store.store_name} rất thoáng, cà phê muối pha đậm vị.`,
        owner_reply: 'Go Cà Phê cảm ơn bạn đã ghé ủng hộ chi nhánh ạ!',
      },
      {
        reviewer_name: 'Quốc Dũng',
        rating: 4,
        tags: ['Wifi ổn định', 'Phục vụ nhiệt tình'],
        comment: 'Nhân viên thân thiện, gọi món QR tại bàn rất tiện.',
      },
      {
        reviewer_name: 'Ngọc Mai',
        rating: 5,
        tags: ['Nhạc nhẹ nhàng', 'Giá hợp lý'],
        comment: 'Trà đào cam sả tươi ngon, ngồi làm việc rất thích.',
        owner_reply: 'Hẹn sớm gặp lại bạn tại Go Cà Phê nhé!',
      },
    ];

    for (let r = 0; r < sampleReviews.length; r++) {
      const rv = sampleReviews[r];
      const slug = code.toLowerCase().replace(/[^a-z0-9]/g, '');
      const email = `review.${slug}.${r + 1}@gmail.com`;
      await StoreReviewModel.findOneAndUpdate(
        { store_id: store._id, canonical_email: email },
        {
          $setOnInsert: {
            store_id: store._id,
            store_name: store.store_name,
            reviewer_name: rv.reviewer_name,
            email_masked: `re***@gmail.com`,
            canonical_email: email,
            rating: rv.rating,
            tags: rv.tags,
            comment: rv.comment,
            images: [],
            status: 'PUBLISHED',
            ...(rv.owner_reply
              ? {
                  owner_reply: rv.owner_reply,
                  replied_by_name: 'Admin Hệ Thống',
                  replied_at: new Date(),
                }
              : {}),
          },
        },
        { upsert: true }
      );
    }
    console.log(`  + Đã tạo ${sampleReviews.length} đánh giá khách hàng cho ${code}`);
  }
}

async function run() {
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) throw new Error('Thiếu DATABASE_URL trong be/.env');

  await mongoose.connect(dbUrl);
  console.log('✅ Đã kết nối MongoDB Atlas.');

  // Cập nhật ảnh mặc định cho cơ sở 1 nếu chưa có
  const firstStore = await StoreConfigModel.findOne({ is_active: true }).sort({ created_at: 1 }).exec();
  if (firstStore && !firstStore.image_url) {
    firstStore.image_url =
      'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=900&q=85';
    await firstStore.save();
  }

  for (const s of NEW_STORES) {
    await StoreConfigModel.findOneAndUpdate(
      { store_code: s.store_code },
      { $setOnInsert: s },
      { upsert: true, returnDocument: 'after' }
    );
  }

  const allStores = await StoreConfigModel.find({ is_active: true }).sort({ created_at: 1 }).exec();
  console.log(`📌 Tổng số cơ sở đang hoạt động: ${allStores.length}`);

  for (let i = 0; i < allStores.length; i++) {
    await ensureStoreData(allStores[i], i);
  }

  // Cập nhật tài khoản Quản lý hiện có để quản lý cả 3 cơ sở
  const allStoreIds = allStores.map((s) => s._id);
  const managers = await UserModel.find({ role: 'quan_ly', is_active: true }).exec();
  for (const mgr of managers) {
    mgr.assigned_store_id = allStoreIds[0];
    mgr.assigned_stores = allStoreIds;
    await mgr.save();
  }
  console.log(`✅ Đã đồng bộ ${managers.length} tài khoản Quản lý phụ trách toàn bộ ${allStoreIds.length} cơ sở.`);

  await mongoose.disconnect();
  console.log('\n🎉 Hoàn tất tạo 3 cơ sở và seed dữ liệu đầy đủ cho từng cơ sở!');
}

run().catch((err) => {
  console.error('❌ Lỗi seed 3 cơ sở:', err);
  process.exit(1);
});

import { ShiftConfigModel } from '../../pho_ca_lam_lich/scheduling/models/shift-config.model.js';

export interface VatCalculationInput {
  storeDoc: {
    _id?: any;
    vat_enabled?: boolean;
    vat_rate?: number;
    vat_apply_mode?: 'ALL' | 'SPECIFIC_SHIFTS' | string;
    vat_applied_shifts?: string[];
  } | null;
  taxableAmount: number;
  shiftId?: string;
  shiftName?: string;
}

function parseMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

async function resolveCurrentStoreShift(storeId: string): Promise<{ id: string; name: string; code: string } | null> {
  const shifts = await ShiftConfigModel.find({
    $or: [{ store_id: storeId }, { store_id: null }],
    is_active: true,
  })
    .sort({ display_order: 1 })
    .lean()
    .exec();

  if (shifts.length === 0) return null;

  // Giờ hiện tại theo múi giờ Việt Nam (UTC+7)
  const nowVn = new Date(Date.now() + 7 * 60 * 60 * 1000);
  const nowMins = nowVn.getUTCHours() * 60 + nowVn.getUTCMinutes();

  for (const sh of shifts as any[]) {
    const start = parseMinutes(sh.start_time || '00:00');
    const end = parseMinutes(sh.end_time || '23:59');
    const inRange =
      start <= end
        ? nowMins >= start && nowMins < end
        : nowMins >= start || nowMins < end;
    if (inRange) {
      return {
        id: String(sh._id),
        name: String(sh.shift_name || ''),
        code: String(sh.shift_code || ''),
      };
    }
  }
  return null;
}

export async function calculateOrderVatForStore(
  input: VatCalculationInput
): Promise<{ vatRate: number; vatAmount: number }> {
  const storeDoc = input.storeDoc;
  if (!storeDoc || !storeDoc.vat_enabled) {
    return { vatRate: 0, vatAmount: 0 };
  }

  const mode = storeDoc.vat_apply_mode || 'ALL';
  const appliedShifts: string[] = storeDoc.vat_applied_shifts || [];
  let isVatApplied = false;

  if (mode === 'ALL') {
    isVatApplied = true;
  } else if (mode === 'SPECIFIC_SHIFTS') {
    let shiftName = (input.shiftName || '').toLowerCase().trim();
    let shiftId = (input.shiftId || '').toLowerCase().trim();
    let shiftCode = '';

    if (!shiftName && !shiftId && storeDoc._id) {
      const currentShift = await resolveCurrentStoreShift(String(storeDoc._id));
      if (currentShift) {
        shiftName = currentShift.name.toLowerCase().trim();
        shiftId = currentShift.id.toLowerCase().trim();
        shiftCode = currentShift.code.toLowerCase().trim();
      }
    }

    isVatApplied = appliedShifts.some((s) => {
      const target = String(s).toLowerCase().trim();
      if (!target) return false;
      return (
        target === shiftName ||
        target === shiftId ||
        (shiftCode && target === shiftCode) ||
        (shiftName && (shiftName.includes(target) || target.includes(shiftName)))
      );
    });
  }

  if (!isVatApplied) {
    return { vatRate: 0, vatAmount: 0 };
  }

  const vatRate = Number(storeDoc.vat_rate ?? 8);
  const taxable = Math.max(0, Number(input.taxableAmount || 0));
  const vatAmount = Math.round((taxable * vatRate) / 100);
  return { vatRate, vatAmount };
}

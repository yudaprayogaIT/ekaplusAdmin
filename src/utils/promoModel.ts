import {
  benefitNumbers,
  conditionNumbers,
  customerLevels,
  promoTypes,
  type NumberField,
  type PromoBranch,
  type PromoCustomer,
  type PromoDraft,
  type PromoErrors,
  type PromoRecord,
  type PromoType,
} from "@/types/promo";

export const benefitFields: Record<PromoType, (keyof typeof benefitNumbers)[]> = {
  "Percentage Discount": ["discount_percentage", "max_discount_amount"],
  "Fixed Discount": ["discount_amount"],
  "Special Price": ["special_price"],
  "Bonus Item": ["bonus_qty"],
  "Free Shipping": [],
  Other: [],
};

const numbers = { ...benefitNumbers, ...conditionNumbers, sort_order: "Urutan" };
const numberFields = Object.keys(numbers) as NumberField[];
const jakarta = "Asia/Jakarta";
const calendar = new Intl.DateTimeFormat("sv-SE", {
  timeZone: jakarta, dateStyle: "short", timeStyle: "medium",
});
const dateDisplay = new Intl.DateTimeFormat("id-ID", {
  timeZone: jakarta, dateStyle: "medium", timeStyle: "medium",
});
export const rupiah = new Intl.NumberFormat("id-ID", {
  style: "currency", currency: "IDR", maximumFractionDigits: 2,
});

export function asObject(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

export function asText(value: unknown): string {
  return typeof value === "number" || typeof value === "string" ? String(value) : "";
}

export function isRecordId(value: unknown): value is string | number {
  return (typeof value === "number" && Number.isFinite(value)) ||
    (typeof value === "string" && value.trim().length > 0);
}

export function linkId(value: unknown) {
  return asText(asObject(value).id ?? value).trim();
}

export function isChecked(value: unknown) {
  return value === 1 || value === "1" || value === true;
}

export function isMediaReference(value: string) {
  if (/^(?:\/(?!\/)|files\/)[^\s]+$/.test(value) || /^[\w.-]+$/.test(value)) return true;
  if (!/^https?:\/\//i.test(value)) return false;
  try {
    return Boolean(new URL(value).hostname);
  } catch {
    return false;
  }
}

export function isPromoType(value: unknown): value is PromoType {
  return typeof value === "string" && Object.hasOwn(promoTypes, value);
}

// Treat the documented wall-clock format as WIB and honor explicit offsets.
export function parsePromoDate(value: unknown): Date | null {
  const match = asText(value).trim().match(
    /^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})(?::(\d{2})(\.\d+)?)?(Z|[+-]\d{2}:\d{2})?$/,
  );
  if (!match) return null;
  const [, day, minute, second = "00", fraction = "", zone = "+07:00"] = match;
  const wall = `${day}T${minute}:${second}`;
  const check = new Date(`${wall}Z`);
  if (!Number.isFinite(check.getTime()) || check.toISOString().slice(0, 19) !== wall) return null;
  const instant = new Date(`${wall}${fraction}${zone}`);
  return Number.isFinite(instant.getTime()) ? instant : null;
}

export function dateInput(value: unknown) {
  const date = parsePromoDate(value);
  return date ? calendar.format(date).replace(" ", "T") : "";
}

export function formatPromoDate(value: unknown) {
  const date = parsePromoDate(value);
  return date ? dateDisplay.format(date) : "—";
}

export function promoStatus(promo: Pick<PromoRecord, "is_active" | "start_date" | "end_date">, now: number) {
  if (promo.is_active === 0 || promo.is_active === "0" || promo.is_active === false) return "Nonaktif";
  const start = parsePromoDate(promo.start_date);
  const end = parsePromoDate(promo.end_date);
  if (!start || !end || end < start || !isChecked(promo.is_active)) return "Tidak diketahui";
  if (now < start.getTime()) return "Terjadwal";
  if (now > end.getTime()) return "Berakhir";
  return "Berlangsung";
}

function childIdentity(row: Record<string, unknown>) {
  if (isRecordId(row.id)) return { id: row.id };
  if (typeof row.name === "string" && row.name.trim()) return { name: row.name };
  return {};
}

export function customerKey(row: Pick<PromoCustomer, "level" | "customer_id" | "branch">) {
  return JSON.stringify([row.level.trim().toUpperCase(), row.customer_id.trim(), row.branch?.trim() || ""]);
}

function readBranches(value: unknown): PromoBranch[] {
  if (!Array.isArray(value)) return [];
  return value.map((value) => {
    const row = asObject(value);
    return { ...childIdentity(row), branch: linkId(row.branch) };
  });
}

function readCustomers(value: unknown): PromoCustomer[] {
  if (!Array.isArray(value)) return [];
  return value.map((value) => {
    const row = asObject(value);
    const branch = linkId(row.branch);
    return {
      ...childIdentity(row),
      level: asText(row.level).trim().toUpperCase() as PromoCustomer["level"],
      customer_id: asText(row.customer_id).trim(),
      customer_name: asText(row.customer_name),
      ...(branch ? { branch } : {}),
    };
  });
}

export function toDraft(record?: PromoRecord): PromoDraft {
  const values = Object.fromEntries(
    numberFields.map((key) => [key, asText(record?.[key]) || "0"]),
  ) as Record<NumberField, string>;
  return {
    ...values,
    promo_name: asText(record?.promo_name),
    promo_type: isPromoType(record?.promo_type) ? record.promo_type : "",
    description: asText(record?.description),
    terms_and_conditions: asText(record?.terms_and_conditions),
    start_date: dateInput(record?.start_date),
    end_date: dateInput(record?.end_date),
    is_active: isChecked(record?.is_active),
    is_featured: isChecked(record?.is_featured),
    is_combinable: isChecked(record?.is_combinable),
    bonus_item: linkId(record?.bonus_item),
    branch_scope: record?.branch_scope === "Selected" ? "Selected" : "All",
    customer_scope: record?.customer_scope === "Selected" ? "Selected" : "All",
    branches: readBranches(record?.branches),
    customers: readCustomers(record?.customers),
    banner: asText(record?.banner),
    promo_image: asText(record?.promo_image),
  };
}

export function changePromoType(draft: PromoDraft, promo_type: PromoDraft["promo_type"]): PromoDraft {
  const visible = promo_type ? benefitFields[promo_type] : [];
  const next = { ...draft, promo_type, bonus_item: promo_type === "Bonus Item" ? draft.bonus_item : "" };
  for (const field of Object.keys(benefitNumbers) as (keyof typeof benefitNumbers)[]) {
    if (!visible.includes(field)) next[field] = "0";
  }
  return next;
}

export function validatePromo(draft: PromoDraft): PromoErrors {
  const errors: PromoErrors = {};
  for (const key of ["promo_name", "description", "terms_and_conditions"] as const) {
    if (!draft[key].trim()) errors[key] = "Wajib diisi.";
  }
  if (!draft.promo_type) errors.promo_type = "Pilih jenis promo.";

  const start = parsePromoDate(draft.start_date);
  const end = parsePromoDate(draft.end_date);
  if (!start) errors.start_date = "Masukkan tanggal dan jam mulai yang valid.";
  if (!end) errors.end_date = "Masukkan tanggal dan jam berakhir yang valid.";
  else if (start && end < start) errors.end_date = "Waktu berakhir minimal sama dengan waktu mulai.";

  const visible = draft.promo_type ? benefitFields[draft.promo_type] : [];
  for (const key of ["sort_order", ...Object.keys(conditionNumbers), ...visible] as NumberField[]) {
    const value = Number(draft[key]);
    const integer = key === "sort_order" || key === "usage_limit" || key === "usage_limit_per_customer";
    if (!draft[key].trim() || !Number.isFinite(value) || (integer && !Number.isSafeInteger(value))) {
      errors[key] = integer ? "Isi dengan bilangan bulat yang valid." : "Isi dengan angka yang valid.";
    } else if (key !== "sort_order" && value < 0) {
      errors[key] = "Nilai minimal 0.";
    } else if (visible.includes(key as keyof typeof benefitNumbers) && key !== "max_discount_amount" && value <= 0) {
      errors[key] = "Nilai harus lebih dari 0.";
    } else if (key === "discount_percentage" && value > 100) {
      errors[key] = "Persentase maksimal 100%.";
    }
  }
  if (draft.promo_type === "Bonus Item" && !draft.bonus_item) errors.bonus_item = "Pilih item bonus.";
  if (draft.branch_scope === "Selected") {
    const branches = draft.branches.map((row) => row.branch.trim());
    if (!branches.length || branches.some((branch) => !branch) || new Set(branches).size !== branches.length) {
      errors.branches = "Pilih minimal satu cabang yang berbeda.";
    }
  }
  if (draft.customer_scope === "Selected") {
    if (!draft.customers.length ||
        draft.customers.some((row) => !customerLevels.includes(row.level) || !row.customer_id.trim()) ||
        new Set(draft.customers.map(customerKey)).size !== draft.customers.length) {
      errors.customers = "Pilih minimal satu target customer yang valid dan berbeda.";
    }
  }
  return errors;
}

export function toPayload(draft: PromoDraft, original?: PromoRecord) {
  const value = changePromoType(draft, draft.promo_type);
  const { branches, customers, bonus_item, banner, promo_image, ...fields } = value;
  const initial = original ? toDraft(original) : undefined;
  const branchesChanged = !initial || initial.branch_scope !== value.branch_scope ||
    (value.branch_scope === "Selected" && JSON.stringify(initial.branches) !== JSON.stringify(branches));
  const customersChanged = !initial || initial.customer_scope !== value.customer_scope ||
    (value.customer_scope === "Selected" && JSON.stringify(initial.customers) !== JSON.stringify(customers));
  return {
    ...fields,
    ...Object.fromEntries(numberFields.map((name) => [name, Number(value[name])])),
    promo_name: value.promo_name.trim(),
    description: value.description.trim(),
    terms_and_conditions: value.terms_and_conditions.trim(),
    start_date: dateInput(value.start_date).replace("T", " "),
    end_date: dateInput(value.end_date).replace("T", " "),
    is_active: Number(value.is_active),
    is_featured: Number(value.is_featured),
    is_combinable: Number(value.is_combinable),
    ...(value.promo_type === "Bonus Item" || (original && linkId(original.bonus_item)) ? { bonus_item } : {}),
    ...(branchesChanged ? { branches: value.branch_scope === "Selected" ? branches : [] } : {}),
    ...(customersChanged ? { customers: value.customer_scope === "Selected" ? customers : [] } : {}),
    ...(original ? {} : { item_scope: "All", items: [] }),
    ...(banner !== initial?.banner ? { banner: banner.trim() } : {}),
    ...(promo_image !== initial?.promo_image ? { promo_image: promo_image.trim() } : {}),
  };
}

export function benefitLabel(promo: PromoRecord | PromoDraft, itemLabel?: string) {
  switch (promo.promo_type) {
    case "Percentage Discount": {
      const maximum = Number(promo.max_discount_amount);
      return `Diskon ${asText(promo.discount_percentage) || "0"}%${maximum > 0 ? ` · Maks. ${rupiah.format(maximum)}` : ""}`;
    }
    case "Fixed Discount":
      return `Diskon ${rupiah.format(Number(promo.discount_amount) || 0)}`;
    case "Special Price":
      return `Harga ${rupiah.format(Number(promo.special_price) || 0)}`;
    case "Bonus Item":
      return `Bonus ${asText(promo.bonus_qty) || "0"} × ${itemLabel || asText(asObject(promo.bonus_item).item_name) || linkId(promo.bonus_item) || "item"}`;
    case "Free Shipping":
      return "Gratis Ongkir";
    case "Other":
      return "Lihat deskripsi dan ketentuan";
    default:
      return "—";
  }
}

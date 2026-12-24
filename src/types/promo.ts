export const promoTypes = {
  "Percentage Discount": "Diskon Persentase",
  "Fixed Discount": "Diskon Nominal",
  "Special Price": "Harga Khusus",
  "Bonus Item": "Bonus Item",
  "Free Shipping": "Gratis Ongkir",
  Other: "Lainnya",
} as const;

export const customerLevels = ["NBID", "GPID", "GCID", "BCID"] as const;

export type PromoType = keyof typeof promoTypes;
export type CustomerLevel = (typeof customerLevels)[number];
export type RecordId = string | number;
export type Scope = "All" | "Selected";
export const promoMediaFields = ["banner", "promo_image"] as const;
export type PromoMediaField = (typeof promoMediaFields)[number];
export type PromoFiles = Partial<Record<PromoMediaField, File>>;

type ChildIdentity = { id?: RecordId; name?: string };
export type PromoBranch = ChildIdentity & { branch: string };
export type PromoCustomer = ChildIdentity & {
  level: CustomerLevel;
  customer_id: string;
  customer_name: string;
  branch?: string;
};

export type LookupOption = {
  id: string;
  label: string;
  code?: string;
  branch?: string;
  branchLabel?: string;
};

export const benefitNumbers = {
  discount_percentage: "Persentase Diskon (%)",
  max_discount_amount: "Maksimum Diskon (Rp)",
  discount_amount: "Nominal Diskon (Rp)",
  special_price: "Harga Khusus (Rp)",
  bonus_qty: "Kuantitas Bonus",
} as const;

export const conditionNumbers = {
  minimum_purchase_amount: "Minimal Pembelian (Rp)",
  minimum_purchase_qty: "Minimal Kuantitas",
  usage_limit: "Batas Penggunaan Total",
  usage_limit_per_customer: "Batas Penggunaan per Customer",
} as const;

export type NumberField = keyof typeof benefitNumbers | keyof typeof conditionNumbers | "sort_order";

export type PromoDraft = Record<NumberField, string> & {
  promo_name: string;
  promo_type: PromoType | "";
  description: string;
  terms_and_conditions: string;
  start_date: string;
  end_date: string;
  is_active: boolean;
  is_featured: boolean;
  is_combinable: boolean;
  bonus_item: string;
  branch_scope: Scope;
  customer_scope: Scope;
  branches: PromoBranch[];
  customers: PromoCustomer[];
  banner: string;
  promo_image: string;
};

export type PromoRecord = Partial<Record<keyof PromoDraft, unknown>> & {
  id: RecordId;
  name?: string;
  item_scope?: Scope;
  items?: unknown[];
};

export type PromoErrors = Partial<Record<keyof PromoDraft, string>>;

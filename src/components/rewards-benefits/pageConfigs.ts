export type FieldConfig = {
  key: string;
  label: string;
  type?: "text" | "number" | "date" | "select" | "textarea" | "checkbox";
  required?: boolean;
  options?: string[];
  readOnly?: boolean;
};

export type ColumnConfig = {
  key: string;
  label: string;
  format?: "currency" | "number" | "date" | "datetime" | "percent" | "status";
};

export type ActionConfig = {
  key: string;
  label: string;
  statuses?: string[];
  tone?: "primary" | "danger" | "neutral";
};

export type RewardsPageConfig = {
  title: string;
  description: string;
  resource: string;
  permission: string;
  columns: ColumnConfig[];
  fields?: FieldConfig[];
  actions?: ActionConfig[];
  createLabel?: string;
  readOnly?: boolean;
  special?: "distribution" | "usage" | "balance";
};

const lifecycle: ActionConfig[] = [
  { key: "activate", label: "Aktifkan", statuses: ["DRAFT"], tone: "primary" },
  { key: "deactivate", label: "Nonaktifkan", statuses: ["ACTIVE"], tone: "danger" },
  { key: "delete", label: "Hapus", statuses: ["DRAFT"], tone: "danger" },
];

const masterBase: FieldConfig[] = [
  { key: "name", label: "Kode", required: true },
  { key: "status", label: "Status", type: "select", options: ["DRAFT", "ACTIVE", "INACTIVE"], readOnly: true },
];

export const rewardsPageConfigs: Record<string, RewardsPageConfig> = {
  programs: {
    title: "Program", description: "Kelola program pencapaian dan hadiah langsung.", resource: "program", permission: "program.read",
    columns: [
      { key: "name", label: "Kode" }, { key: "program_name", label: "Nama" }, { key: "program_type", label: "Tipe" },
      { key: "start_date", label: "Mulai", format: "date" }, { key: "end_date", label: "Selesai", format: "date" },
      { key: "budget_amount", label: "Budget", format: "currency" }, { key: "status", label: "Status", format: "status" },
    ],
    fields: [...masterBase, { key: "program_name", label: "Nama program", required: true }, { key: "short_description", label: "Deskripsi singkat", type: "textarea", required: true }, { key: "program_type", label: "Tipe", type: "select", options: ["SALES_TARGET", "EVENT"], required: true }, { key: "start_date", label: "Tanggal mulai", type: "date", required: true }, { key: "end_date", label: "Tanggal selesai", type: "date", required: true }, { key: "participation_mode", label: "Cara ikut", type: "select", options: ["AUTO", "OPT_IN", "INVITE_ONLY"] }, { key: "target_threshold", label: "Target omzet", type: "number" }, { key: "target_reward_name", label: "Nama hadiah langsung" }, { key: "is_public", label: "Publik", type: "checkbox" }],
    actions: lifecycle, createLabel: "Buat Program",
  },
  participants: {
    title: "Peserta & Pencapaian", description: "Progress terverifikasi per GP dan sumber transaksi.", resource: "program_participant", permission: "program_participant.read",
    columns: [{ key: "gp_name", label: "GP" }, { key: "program_name", label: "Program" }, { key: "progress_value", label: "Progress", format: "currency" }, { key: "target_value", label: "Target", format: "currency" }, { key: "progress_percent", label: "%", format: "percent" }, { key: "progress_as_of", label: "Data as-of", format: "datetime" }, { key: "status", label: "Status", format: "status" }],
    fields: [{ key: "program_id", label: "ID Program", type: "number", required: true }, { key: "gpid", label: "ID GP", type: "number", required: true }, { key: "status", label: "Status", type: "select", options: ["IN_PROGRESS"] }],
    actions: [{ key: "approve", label: "Verifikasi", statuses: ["IN_PROGRESS"], tone: "primary" }], createLabel: "Enroll Peserta",
  },
  awards: {
    title: "Hadiah Program", description: "Verifikasi dan fulfillment hadiah program tanpa voucher.", resource: "program_award", permission: "program_award.read", readOnly: true,
    columns: [{ key: "program_name", label: "Program" }, { key: "gp_name", label: "GP" }, { key: "reward_name", label: "Hadiah" }, { key: "actual_cost", label: "Biaya Aktual", format: "currency" }, { key: "status", label: "Status", format: "status" }],
    actions: [{ key: "approve", label: "Approve", statuses: ["PENDING", "PENDING_VERIFICATION"], tone: "primary" }, { key: "process", label: "Proses", statuses: ["APPROVED"], tone: "primary" }, { key: "fulfill", label: "Fulfill", statuses: ["PROCESSING"], tone: "primary" }, { key: "reject", label: "Reject", statuses: ["PENDING", "PENDING_VERIFICATION", "APPROVED"], tone: "danger" }],
  },
  promos: {
    title: "Promo", description: "Kelola diskon, harga khusus dan bonus langsung transaksi.", resource: "promo", permission: "promo.read",
    columns: [{ key: "name", label: "Kode" }, { key: "promo_name", label: "Nama" }, { key: "promo_type", label: "Tipe" }, { key: "start_date", label: "Mulai", format: "date" }, { key: "end_date", label: "Selesai", format: "date" }, { key: "quota", label: "Kuota", format: "number" }, { key: "status", label: "Status", format: "status" }],
    fields: [...masterBase, { key: "promo_name", label: "Nama promo", required: true }, { key: "short_description", label: "Deskripsi singkat", type: "textarea" }, { key: "promo_type", label: "Tipe", type: "select", options: ["PERCENT_DISCOUNT", "FIXED_DISCOUNT", "SPECIAL_PRICE", "BONUS_ITEM"], required: true }, { key: "discount_percent", label: "Diskon (%)", type: "number" }, { key: "discount_amount", label: "Diskon tetap", type: "number" }, { key: "max_discount_amount", label: "Maksimal diskon", type: "number" }, { key: "special_price", label: "Harga khusus", type: "number" }, { key: "item_ref", label: "Item qualifying" }, { key: "uom", label: "UOM" }, { key: "start_date", label: "Tanggal mulai", type: "date", required: true }, { key: "end_date", label: "Tanggal selesai", type: "date", required: true }, { key: "quota", label: "Kuota", type: "number" }, { key: "budget_amount", label: "Budget", type: "number" }, { key: "is_public", label: "Publik", type: "checkbox" }],
    actions: lifecycle, createLabel: "Buat Promo",
  },
  promoApplications: {
    title: "Penggunaan Promo", description: "Validasi dan realisasi manfaat promo pada dokumen ERP.", resource: "promo_application", permission: "promo_application.read", readOnly: true,
    columns: [{ key: "promo_name", label: "Promo" }, { key: "gp_name", label: "GP" }, { key: "branch_name", label: "Cabang" }, { key: "source_id", label: "Dokumen" }, { key: "discount_amount", label: "Manfaat", format: "currency" }, { key: "status", label: "Status", format: "status" }],
    actions: [{ key: "approve", label: "Validasi", statuses: ["DRAFT", "PENDING"] }, { key: "process", label: "Reserve", statuses: ["APPROVED"] }, { key: "finalize", label: "Finalize", statuses: ["RESERVED", "PROCESSING"], tone: "primary" }, { key: "release", label: "Release", statuses: ["RESERVED", "PROCESSING"], tone: "danger" }, { key: "reverse", label: "Reverse", statuses: ["APPLIED"], tone: "danger" }],
  },
  periods: {
    title: "Periode Poin", description: "Periode, kesiapan dan masa berlaku poin.", resource: "loyalty_period", permission: "loyalty_period.read",
    columns: [{ key: "name", label: "Kode" }, { key: "period_name", label: "Periode" }, { key: "date_from", label: "Mulai", format: "date" }, { key: "date_to", label: "Selesai", format: "date" }, { key: "expiry_mode", label: "Expiry" }, { key: "point_ready", label: "Point Ready" }, { key: "status", label: "Status", format: "status" }],
    fields: [...masterBase, { key: "period_name", label: "Nama periode", required: true }, { key: "rule_id", label: "ID Rule", type: "number", required: true }, { key: "date_from", label: "Tanggal mulai", type: "date", required: true }, { key: "date_to", label: "Tanggal selesai", type: "date", required: true }, { key: "expiry_mode", label: "Expiry", type: "select", options: ["NEVER", "DURATION", "PERIOD_END"] }, { key: "point_ready", label: "Point ready", type: "select", options: ["IMMEDIATE", "AFTER_PERIOD_END"] }], actions: lifecycle, createLabel: "Buat Periode",
  },
  rules: {
    title: "Aturan Poin", description: "Aturan pembagi poin per sales account.", resource: "loyalty_rule", permission: "loyalty_rule.read",
    columns: [{ key: "name", label: "Kode" }, { key: "rule_name", label: "Nama" }, { key: "status", label: "Status", format: "status" }],
    fields: [...masterBase, { key: "rule_name", label: "Nama aturan", required: true }, { key: "sales_account", label: "Sales account", required: true }, { key: "standard_divider", label: "Standard divider", type: "number", required: true }], actions: lifecycle, createLabel: "Buat Aturan",
  },
  levels: {
    title: "Level Membership", description: "Threshold level berdasarkan total poin earned.", resource: "loyalty_level", permission: "loyalty_level.read",
    columns: [{ key: "level_name", label: "Level" }, { key: "min_point", label: "Minimum Poin", format: "number" }, { key: "color", label: "Warna" }, { key: "disabled", label: "Disabled" }],
    fields: [{ key: "level_name", label: "Nama level", required: true }, { key: "min_point", label: "Minimum poin", type: "number", required: true }, { key: "color", label: "Warna", required: true }, { key: "description", label: "Deskripsi", type: "textarea" }, { key: "disabled", label: "Disabled", type: "checkbox" }], createLabel: "Buat Level",
  },
  calculations: {
    title: "Kalkulasi Poin", description: "Batch kalkulasi dan hasil per GP.", resource: "loyalty_calculation_batch", permission: "loyalty_calculation.read", readOnly: true,
    columns: [{ key: "id", label: "Batch" }, { key: "period_name", label: "Periode" }, { key: "calculation_count", label: "Hasil", format: "number" }, { key: "progress", label: "Progress", format: "percent" }, { key: "status", label: "Status", format: "status" }],
  },
  balances: {
    title: "Saldo GP", description: "Saldo GP read-only yang dihitung dari ledger.", resource: "loyalty_point_ledger", permission: "loyalty_point_ledger.read", readOnly: true, special: "balance",
    columns: [{ key: "gp_name", label: "GP" }, { key: "level_name", label: "Level" }, { key: "earned_point", label: "Earned", format: "number" }, { key: "used_point", label: "Used", format: "number" }, { key: "reserved_point", label: "Reserved", format: "number" }, { key: "available_point", label: "Available", format: "number" }, { key: "valid_to", label: "Berlaku sampai", format: "date" }],
  },
  rewards: {
    title: "Katalog Penukaran", description: "Reward loyalty yang menghasilkan voucher.", resource: "loyalty_reward", permission: "loyalty_reward.read",
    columns: [{ key: "name", label: "Kode" }, { key: "reward_name", label: "Reward" }, { key: "category_name", label: "Kategori" }, { key: "point_required", label: "Poin", format: "number" }, { key: "voucher_name", label: "Template Voucher" }, { key: "status", label: "Status", format: "status" }],
    fields: [...masterBase, { key: "reward_name", label: "Nama reward", required: true }, { key: "reward_type", label: "ID Tipe", type: "number", required: true }, { key: "reward_category", label: "ID Kategori", type: "number", required: true }, { key: "reward_partner", label: "ID Partner", type: "number" }, { key: "voucher_template_id", label: "ID Template Voucher", type: "number", required: true }, { key: "point_required", label: "Poin", type: "number", required: true }, { key: "requires_approval", label: "Perlu approval", type: "checkbox" }, { key: "is_public", label: "Publik", type: "checkbox" }], actions: lifecycle, createLabel: "Buat Reward",
  },
  rewardMasters: {
    title: "Master Reward", description: "Tipe, kategori dan partner reward.", resource: "loyalty_reward_master", permission: "loyalty_reward_category.read",
    columns: [{ key: "master_type", label: "Jenis Master" }, { key: "name", label: "Kode" }, { key: "type_name", label: "Tipe" }, { key: "category_name", label: "Kategori" }, { key: "partner_name", label: "Partner" }],
    fields: [{ key: "resource", label: "Jenis master", type: "select", options: ["loyalty_reward_type", "loyalty_reward_category", "loyalty_reward_partner"], required: true }, { key: "name", label: "Kode" }, { key: "type_name", label: "Nama tipe" }, { key: "category_name", label: "Nama kategori" }, { key: "partner_name", label: "Nama partner" }, { key: "description", label: "Deskripsi", type: "textarea" }, { key: "disabled", label: "Disabled", type: "checkbox" }], readOnly: false, createLabel: "Buat Master",
  },
  redemptions: {
    title: "Penukaran Poin", description: "Approval penukaran dan penerbitan voucher.", resource: "loyalty_redemption", permission: "loyalty_redemption.read", readOnly: true,
    columns: [{ key: "name", label: "Kode" }, { key: "gp_name", label: "GP" }, { key: "reward_name", label: "Reward" }, { key: "quantity", label: "Qty", format: "number" }, { key: "point_used", label: "Poin", format: "number" }, { key: "created_at", label: "Waktu", format: "datetime" }, { key: "status", label: "Status", format: "status" }],
    actions: [{ key: "approve", label: "Approve & Terbitkan Voucher", statuses: ["PENDING"], tone: "primary" }, { key: "reject", label: "Reject", statuses: ["PENDING"], tone: "danger" }],
  },
  vouchers: {
    title: "Master Voucher", description: "Template, manfaat, validitas dan kuota voucher.", resource: "voucher_template", permission: "voucher_template.read",
    columns: [{ key: "name", label: "Kode" }, { key: "voucher_name", label: "Nama" }, { key: "voucher_type", label: "Tipe" }, { key: "distribution_mode", label: "Channel" }, { key: "quota", label: "Kuota", format: "number" }, { key: "issued_count", label: "Issued", format: "number" }, { key: "available_quota", label: "Tersedia", format: "number" }, { key: "status", label: "Status", format: "status" }],
    fields: [...masterBase, { key: "voucher_name", label: "Nama voucher", required: true }, { key: "voucher_type", label: "Tipe", type: "select", options: ["FIXED_DISCOUNT", "PERCENT_DISCOUNT", "PHYSICAL_GIFT", "PRODUCT"], required: true }, { key: "face_value", label: "Nilai", type: "number" }, { key: "discount_percent", label: "Diskon (%)", type: "number" }, { key: "distribution_mode", label: "Channel", type: "select", options: ["PUBLIC_CLAIM", "DIRECT", "POINT_REDEMPTION"], required: true }, { key: "validity_mode", label: "Validitas", type: "select", options: ["FIXED_DATE", "DAYS_FROM_ISSUE"] }, { key: "valid_days", label: "Hari berlaku", type: "number" }, { key: "stock_mode", label: "Mode stok", type: "select", options: ["GLOBAL", "BRANCH", "UNLIMITED"] }, { key: "quota", label: "Kuota", type: "number" }, { key: "per_gp_limit", label: "Limit per GP", type: "number" }], actions: lifecycle, createLabel: "Buat Voucher",
  },
  distributions: {
    title: "Distribusi Voucher", description: "Distribusi template DIRECT ke GP terpilih.", resource: "voucher_distribution_batch", permission: "customer_voucher.distribute", readOnly: true, special: "distribution", createLabel: "Distribusikan Voucher",
    columns: [{ key: "id", label: "Batch" }, { key: "voucher_name", label: "Template" }, { key: "reason", label: "Alasan" }, { key: "total_recipients", label: "Penerima", format: "number" }, { key: "success_count", label: "Berhasil", format: "number" }, { key: "failed_count", label: "Gagal", format: "number" }, { key: "status", label: "Status", format: "status" }],
  },
  customerVouchers: {
    title: "Voucher Pelanggan", description: "Kepemilikan voucher, sumber dan status penggunaan.", resource: "customer_voucher", permission: "customer_voucher.read", readOnly: true,
    columns: [{ key: "voucher_name", label: "Voucher" }, { key: "masked_code", label: "Kode" }, { key: "gp_name", label: "GP Owner" }, { key: "source_type", label: "Sumber" }, { key: "issued_at", label: "Terbit", format: "datetime" }, { key: "valid_to", label: "Berlaku", format: "datetime" }, { key: "status", label: "Status", format: "status" }],
    actions: [{ key: "revoke", label: "Revoke", statuses: ["AVAILABLE"], tone: "danger" }],
  },
  usages: {
    title: "Penggunaan Voucher", description: "Validasi, reservasi dan finalisasi voucher.", resource: "voucher_usage", permission: "voucher_usage.read", readOnly: true, special: "usage", createLabel: "Validasi Voucher",
    columns: [{ key: "voucher_name", label: "Voucher" }, { key: "masked_code", label: "Kode" }, { key: "gp_name", label: "GP" }, { key: "branch_name", label: "Cabang" }, { key: "source_doc_id", label: "Dokumen" }, { key: "actual_value", label: "Manfaat", format: "currency" }, { key: "status", label: "Status", format: "status" }],
    actions: [{ key: "finalize", label: "Finalize", statuses: ["RESERVED"], tone: "primary" }, { key: "release", label: "Release", statuses: ["RESERVED"], tone: "danger" }],
  },
};


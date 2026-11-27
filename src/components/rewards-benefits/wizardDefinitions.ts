export type RewardsWizardDefinition = {
  preview: "program" | "promo" | "voucher" | "reward";
  steps: { title: string; description: string; fields: string[] }[];
};

export const rewardsWizardDefinitions: Record<string, RewardsWizardDefinition> = {
  program: {
    preview: "program",
    steps: [
      { title: "Informasi & jenis", description: "Jelaskan program dan pilih jenis pencapaiannya.", fields: ["name", "program_name", "short_description", "program_type"] },
      { title: "Target & hadiah", description: "Tentukan target terukur dan hadiah langsung.", fields: ["target_threshold", "target_reward_name"] },
      { title: "Peserta & cakupan", description: "Atur cara pelanggan mengikuti program.", fields: ["participation_mode", "is_public"] },
      { title: "Periode", description: "Tentukan jadwal program berlangsung.", fields: ["start_date", "end_date"] },
      { title: "Review & publikasi", description: "Periksa seluruh informasi sebelum menyimpan draft.", fields: [] },
    ],
  },
  promo: {
    preview: "promo",
    steps: [
      { title: "Informasi", description: "Beri nama dan penjelasan yang mudah dipahami pelanggan.", fields: ["name", "promo_name", "short_description"] },
      { title: "Manfaat & produk", description: "Pilih bentuk manfaat dan produk yang memenuhi syarat.", fields: ["promo_type", "discount_percent", "discount_amount", "max_discount_amount", "special_price", "item_ref", "uom"] },
      { title: "Target pelanggan", description: "Tentukan apakah promo dapat dilihat pelanggan.", fields: ["is_public"] },
      { title: "Periode & kuota", description: "Atur jadwal, kuota, dan budget internal.", fields: ["start_date", "end_date", "quota", "budget_amount"] },
      { title: "Review & publikasi", description: "Pastikan manfaat, audience, dan periode sudah benar.", fields: [] },
    ],
  },
  voucher_template: {
    preview: "voucher",
    steps: [
      { title: "Informasi & jenis", description: "Jelaskan voucher dan pilih jenis manfaat.", fields: ["name", "voucher_name", "voucher_type"] },
      { title: "Manfaat & channel", description: "Tentukan nilai manfaat dan cara voucher diterbitkan.", fields: ["face_value", "discount_percent", "distribution_mode"] },
      { title: "Kelayakan & cakupan", description: "Atur stok yang tersedia untuk pelanggan.", fields: ["stock_mode"] },
      { title: "Masa pakai & limit", description: "Tentukan validitas, kuota, dan batas per kelompok pelanggan.", fields: ["validity_mode", "valid_days", "quota", "per_gp_limit"] },
      { title: "Review & aktivasi", description: "Periksa channel, manfaat, dan batas stok sebelum menyimpan.", fields: [] },
    ],
  },
  loyalty_reward: {
    preview: "reward",
    steps: [
      { title: "Pilih master voucher", description: "Pilih template aktif dengan channel POINT_REDEMPTION.", fields: ["voucher_template_id"] },
      { title: "Informasi katalog", description: "Atur identitas reward yang dilihat pelanggan.", fields: ["name", "reward_name", "reward_type", "reward_category", "reward_partner"] },
      { title: "Harga poin", description: "Tentukan jumlah poin yang diperlukan.", fields: ["point_required"] },
      { title: "Eligibility & approval", description: "Atur approval dan visibilitas katalog.", fields: ["requires_approval", "is_public"] },
      { title: "Review & publikasi", description: "Periksa mapping voucher dan harga poin sebelum menyimpan.", fields: [] },
    ],
  },
};


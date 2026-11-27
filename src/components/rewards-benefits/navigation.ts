export type RewardsNavItem = {
  label: string;
  href: string;
  permission: string;
  group: "overview" | "program" | "promo" | "loyalty" | "voucher";
  section?: "Pengaturan";
};

export const rewardsNavigation: RewardsNavItem[] = [
  { label: "Ringkasan", href: "/rewards-benefits", permission: "rewards_benefits.read", group: "overview" },
  { label: "Daftar Program", href: "/programs", permission: "program.read", group: "program" },
  { label: "Peserta & Pencapaian", href: "/programs/participants", permission: "program_participant.read", group: "program" },
  { label: "Hadiah Program", href: "/programs/awards", permission: "program_award.read", group: "program" },
  { label: "Daftar Promo", href: "/promos", permission: "promo.read", group: "promo" },
  { label: "Penggunaan Promo", href: "/promos/applications", permission: "promo_application.read", group: "promo" },
  { label: "Katalog Penukaran", href: "/loyalty/rewards", permission: "loyalty_reward.read", group: "loyalty" },
  { label: "Penukaran Poin", href: "/loyalty/redemptions", permission: "loyalty_redemption.read", group: "loyalty" },
  { label: "Saldo Pelanggan", href: "/loyalty/balances", permission: "loyalty_point_ledger.read", group: "loyalty" },
  { label: "Kalkulasi Poin", href: "/loyalty/calculations", permission: "loyalty_calculation.read", group: "loyalty" },
  { label: "Periode Poin", href: "/loyalty/periods", permission: "loyalty_period.read", group: "loyalty", section: "Pengaturan" },
  { label: "Aturan Poin", href: "/loyalty/rules", permission: "loyalty_rule.read", group: "loyalty", section: "Pengaturan" },
  { label: "Level Membership", href: "/loyalty/levels", permission: "loyalty_level.read", group: "loyalty", section: "Pengaturan" },
  { label: "Master Reward", href: "/loyalty/reward-masters", permission: "loyalty_reward_category.read", group: "loyalty", section: "Pengaturan" },
  { label: "Master Voucher", href: "/vouchers", permission: "voucher_template.read", group: "voucher" },
  { label: "Distribusi", href: "/vouchers/distributions", permission: "customer_voucher.distribute", group: "voucher" },
  { label: "Voucher Pelanggan", href: "/vouchers/customers", permission: "customer_voucher.read", group: "voucher" },
  { label: "Penggunaan", href: "/vouchers/usages", permission: "voucher_usage.read", group: "voucher" },
];

export const rewardsGroupLabels = {
  overview: "Ringkasan",
  program: "Program",
  promo: "Promo",
  loyalty: "Loyalty Point",
  voucher: "Voucher",
} as const;

export const rewardsSidebarGroups = [
  { label: "Ringkasan", href: "/rewards-benefits", permission: "rewards_benefits.read", group: "overview" },
  { label: "Program", href: "/programs", permission: "program.read", group: "program" },
  { label: "Promo", href: "/promos", permission: "promo.read", group: "promo" },
  { label: "Loyalty Point", href: "/loyalty/rewards", permission: "loyalty_reward.read", group: "loyalty" },
  { label: "Voucher", href: "/vouchers", permission: "voucher_template.read", group: "voucher" },
] as const;


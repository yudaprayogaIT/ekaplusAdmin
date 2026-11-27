import type { RewardsDataMode } from "@/types/rewardsBenefits";

const requestedMode = process.env.NEXT_PUBLIC_REWARDS_DATA_MODE;

export const REWARDS_DATA_MODE: RewardsDataMode =
  requestedMode === "api" || requestedMode === "mock-api"
    ? requestedMode
    : "mock";

export const REWARDS_MOCK_API_URL =
  process.env.NEXT_PUBLIC_REWARDS_MOCK_API_URL || "http://localhost:4100";

export const isRewardsDemoMode = REWARDS_DATA_MODE !== "api";

export const REWARDS_RESOURCE_ENDPOINTS: Record<string, string> = {
  program: "/api/resource/program",
  program_participant: "/api/resource/program_participant",
  program_award: "/api/resource/program_award",
  promo: "/api/resource/promo",
  promo_application: "/api/resource/promo_application",
  loyalty_period: "/api/resource/loyalty_period",
  loyalty_rule: "/api/resource/loyalty_rule",
  loyalty_level: "/api/resource/loyalty_level",
  loyalty_calculation_batch: "/api/resource/loyalty_calculation_batch",
  loyalty_point_ledger: "/api/resource/loyalty_point_ledger",
  loyalty_reward: "/api/resource/loyalty_reward",
  loyalty_reward_category: "/api/resource/loyalty_reward_category",
  loyalty_reward_type: "/api/resource/loyalty_reward_type",
  loyalty_reward_partner: "/api/resource/loyalty_reward_partner",
  loyalty_redemption: "/api/resource/loyalty_redemption",
  voucher_template: "/api/resource/voucher_template",
  voucher_distribution_batch: "/api/resource/voucher_distribution_batch",
  customer_voucher: "/api/resource/customer_voucher",
  voucher_usage: "/api/resource/voucher_usage",
};


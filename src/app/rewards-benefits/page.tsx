import { Suspense } from "react";
import RequireAuth from "@/components/auth/RequireAuth";
import RewardsOverviewPage from "@/components/rewards-benefits/RewardsOverviewPage";
import { isRewardsDemoMode } from "@/config/rewardsBenefits";
import { rewardsNavigation } from "@/components/rewards-benefits/navigation";

export default function Page() {
  return <RequireAuth permissions={rewardsNavigation.filter((item) => item.group !== "overview").map((item) => item.permission)} alternativeRoles={isRewardsDemoMode ? ["demo"] : undefined} showAccessDenied><Suspense fallback={<div className="h-64 animate-pulse rounded-3xl bg-gray-100" />}><RewardsOverviewPage /></Suspense></RequireAuth>;
}

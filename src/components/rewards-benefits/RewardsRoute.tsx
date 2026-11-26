import { Suspense } from "react";
import RequireAuth from "@/components/auth/RequireAuth";
import RewardsBenefitsPage from "./RewardsBenefitsPage";
import { rewardsPageConfigs } from "./pageConfigs";
import { isRewardsDemoMode } from "@/config/rewardsBenefits";
import RewardsModuleShell from "./RewardsModuleShell";

export default function RewardsRoute({ page }: { page: keyof typeof rewardsPageConfigs }) {
  const config = rewardsPageConfigs[page];
  return (
    <RequireAuth permission={config.permission} alternativeRoles={isRewardsDemoMode ? ["demo"] : undefined} showAccessDenied>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-3xl bg-gray-100" />}>
        <RewardsModuleShell page={page}>
          <RewardsBenefitsPage page={page} />
        </RewardsModuleShell>
      </Suspense>
    </RequireAuth>
  );
}


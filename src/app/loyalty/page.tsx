"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/contexts/AuthContext";
import { rewardsNavigation } from "@/components/rewards-benefits/navigation";
import { isRewardsDemoMode } from "@/config/rewardsBenefits";

export default function Page() {
  const router = useRouter();
  const { hasPermission, hasRole } = useAuth();
  useEffect(() => {
    const demo = isRewardsDemoMode && hasRole("demo");
    const target = rewardsNavigation.find((item) => item.group === "loyalty" && (demo || hasPermission(item.permission)));
    router.replace(target?.href || "/rewards-benefits");
  }, [hasPermission, hasRole, router]);
  return <div className="h-48 animate-pulse rounded-3xl bg-gray-100" aria-label="Membuka halaman Loyalty Point" />;
}

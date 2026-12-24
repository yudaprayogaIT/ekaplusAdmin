"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { FaFlask, FaRotateLeft } from "react-icons/fa6";
import { isRewardsDemoMode, REWARDS_DATA_MODE } from "@/config/rewardsBenefits";
import { createRewardsRepository } from "@/services/rewards";

export default function DemoModeBar() {
  const pathname = usePathname() || "/";
  const [resetting, setResetting] = useState(false);
  const [asOf, setAsOf] = useState("");
  const isPromoAdminRoute = pathname.replace(/\/$/, "") === "/promos";
  const isRewardsRoute = !isPromoAdminRoute && [
    "/rewards-benefits",
    "/programs",
    "/promos",
    "/loyalty",
    "/vouchers",
  ].some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));

  useEffect(() => {
    if (!isRewardsDemoMode || !isRewardsRoute) return;
    void createRewardsRepository(null).getMeta().then((meta) => setAsOf(meta?.as_of || ""));
  }, [isRewardsRoute]);
  if (!isRewardsDemoMode || !isRewardsRoute) return null;

  const reset = async () => {
    if (!window.confirm("Reset seluruh perubahan Rewards & Benefits ke dataset awal?")) return;
    setResetting(true);
    try {
      await createRewardsRepository(null).reset();
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900">
      <span className="inline-flex items-center gap-2 font-semibold">
        <FaFlask aria-hidden /> DEMO · Data dummy
        <span className="font-normal text-amber-700">
          {REWARDS_DATA_MODE === "mock-api" ? "Shared Mock API" : "Local Mock"}
          {asOf ? ` · as-of ${new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "Asia/Jakarta" }).format(new Date(asOf))}` : ""}
        </span>
      </span>
      <button
        type="button"
        onClick={reset}
        disabled={resetting}
        className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 font-semibold hover:bg-amber-100 disabled:opacity-50"
      >
        <FaRotateLeft aria-hidden className={resetting ? "animate-spin" : ""} />
        Reset Demo
      </button>
    </div>
  );
}


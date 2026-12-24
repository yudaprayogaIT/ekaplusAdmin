"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FaChevronRight, FaSliders } from "react-icons/fa6";
import { useAuth } from "@/contexts/AuthContext";
import { isRewardsDemoMode } from "@/config/rewardsBenefits";
import { usePromoAccess } from "@/components/promos/promoAccess";
import { rewardsGroupLabels, rewardsNavigation, type RewardsNavItem } from "./navigation";

function canSee(item: RewardsNavItem, hasPermission: (permission: string) => boolean, demo: boolean) {
  return demo || hasPermission(item.permission);
}

export default function RewardsModuleShell({ page, children }: { page: string; children: React.ReactNode }) {
  const pathname = usePathname() || "";
  const { hasPermission, hasRole } = useAuth();
  const canManagePromo = usePromoAccess();
  const current = rewardsNavigation.find((item) => item.href === pathname) || rewardsNavigation.find((item) => item.href.endsWith(`/${page}`));
  const group = current?.group || "overview";
  const demo = isRewardsDemoMode && hasRole("demo");
  const tabs = rewardsNavigation.filter((item) => item.group === group && (
    item.href === "/promos" ? canManagePromo("read") : canSee(item, hasPermission, demo)
  ));

  return (
    <div className="space-y-5">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-2 text-xs font-medium text-gray-500">
        <Link href="/rewards-benefits" className="hover:text-red-600">Rewards & Benefits</Link>
        {group !== "overview" ? <><FaChevronRight className="h-2.5 w-2.5" /><span>{rewardsGroupLabels[group]}</span></> : null}
        {current?.section ? <><FaChevronRight className="h-2.5 w-2.5" /><span>{current.section}</span></> : null}
        {current && group !== "overview" ? <><FaChevronRight className="h-2.5 w-2.5" /><span className="text-gray-800">{current.label}</span></> : null}
      </nav>

      {tabs.length > 1 ? (
        <div className="overflow-x-auto border-b border-gray-200" aria-label={`Navigasi ${rewardsGroupLabels[group]}`}>
          <div className="flex min-w-max items-end gap-1">
            {tabs.map((tab) => {
              const active = pathname === tab.href;
              return (
                <Link key={tab.href} href={tab.href} aria-current={active ? "page" : undefined} className={`inline-flex items-center gap-2 border-b-2 px-3 py-2.5 text-sm font-semibold transition ${active ? "border-red-600 text-red-700" : "border-transparent text-gray-500 hover:border-gray-300 hover:text-gray-800"}`}>
                  {tab.section ? <FaSliders className="h-3 w-3" /> : null}{tab.section ? `${tab.section}: ${tab.label}` : tab.label}
                </Link>
              );
            })}
          </div>
        </div>
      ) : null}

      {children}
    </div>
  );
}

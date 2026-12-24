import { Suspense } from "react";
import RequireAuth from "@/components/auth/RequireAuth";
import PromoPage from "@/components/promos/PromoPage";

export default function Page() {
  return (
    <RequireAuth>
      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-gray-100" aria-label="Memuat promo" />}>
        <PromoPage />
      </Suspense>
    </RequireAuth>
  );
}

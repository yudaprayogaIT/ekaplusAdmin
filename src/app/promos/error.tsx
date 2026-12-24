"use client";

import Link from "next/link";
import ErrorMessage from "@/components/ui/ErrorMessage";
import { promoButton } from "@/components/promos/promoStyles";

export default function PromoPageError({ reset }: { reset: () => void }) {
  return (
    <div className="space-y-4">
      <Link href="/promos/" className={promoButton}>Kembali ke Promo</Link>
      <ErrorMessage title="Halaman Promo gagal ditampilkan" onRetry={reset} />
    </div>
  );
}

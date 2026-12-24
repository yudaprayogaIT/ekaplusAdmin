"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { conditionNumbers, promoTypes, type PromoRecord } from "@/types/promo";
import PromoPreview, { PromoImage, promoImageCrops } from "./PromoPreview";
import { asText, benefitLabel, formatPromoDate, isChecked, isPromoType, promoStatus, rupiah, toDraft } from "@/utils/promoModel";
import { useMasterLabels } from "./PromoScopes";
import { promoButton, promoPanel, promoPrimary } from "./promoStyles";

function Info({ label, children }: { label: string; children: ReactNode }) {
  return <div className="min-w-0"><dt className="text-xs font-semibold text-gray-600">{label}</dt>
    <dd className="mt-1 whitespace-pre-wrap break-words text-sm">{children}</dd></div>;
}

export default function PromoDetail({ token, record, canEdit, now }: { token: string; record: PromoRecord; canEdit: boolean; now: number }) {
  const [preview, setPreview] = useState(false);
  const values = toDraft(record);
  const branches = useMasterLabels(token, "Branch", [
    ...values.branches.map((row) => row.branch),
    ...values.customers.map((row) => row.branch || ""),
  ]);
  const items = useMasterLabels(token, "Item", [values.bonus_item]);
  const itemLabel = items[values.bonus_item]?.label;

  return (
    <>
      <section className={`${promoPanel} space-y-5`}>
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="text-sm font-medium text-gray-600">{record.name || "Detail Promo"}</p>
            <h1 className="break-words text-2xl font-bold">{values.promo_name}</h1>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={promoButton} aria-haspopup="dialog" onClick={() => setPreview(true)}>Lihat Pratinjau</button>
            {canEdit && <Link className={promoPrimary} href={`/promos/?id=${encodeURIComponent(String(record.id))}&edit=1`}>Edit Promo</Link>}
          </div>
        </header>
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Info label="Jenis Promo">{isPromoType(record.promo_type) ? promoTypes[record.promo_type] : asText(record.promo_type) || "—"}</Info>
          <Info label="Benefit">{benefitLabel(record, itemLabel)}</Info>
          <Info label="Status">{promoStatus(record, now)}</Info>
          <Info label="Mulai (WIB)">{formatPromoDate(record.start_date)}</Info>
          <Info label="Berakhir (WIB)">{formatPromoDate(record.end_date)}</Info>
          <Info label="Promo Unggulan">{values.is_featured ? "Ya" : "Tidak"}</Info>
          <Info label="Urutan">{values.sort_order}</Info>
          <Info label="Deskripsi">{values.description || "—"}</Info>
          <Info label="Syarat & Ketentuan">{values.terms_and_conditions || "—"}</Info>
        </dl>
      </section>
      <section className={`${promoPanel} space-y-4`}>
        <h2 className="font-semibold">Ketentuan Promo</h2>
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Info label={conditionNumbers.minimum_purchase_amount}>{rupiah.format(Number(values.minimum_purchase_amount) || 0)}</Info>
          <Info label={conditionNumbers.minimum_purchase_qty}>{values.minimum_purchase_qty}</Info>
          <Info label={conditionNumbers.usage_limit}>{values.usage_limit}</Info>
          <Info label={conditionNumbers.usage_limit_per_customer}>{values.usage_limit_per_customer}</Info>
          <Info label="Dapat Digabung dengan Promo Lain">{isChecked(record.is_combinable) ? "Ya" : "Tidak"}</Info>
        </dl>
      </section>
      <section className={`${promoPanel} space-y-4`}>
        <h2 className="font-semibold">Cakupan Promo</h2>
        <dl className="grid gap-4 sm:grid-cols-3">
          <Info label="Cabang">
            {record.branch_scope === "All" ? "Semua Cabang" :
              values.branches.map((row) => branches[row.branch]?.label || row.branch).join(", ") || "Pilihan cabang tidak tersedia"}
          </Info>
          <Info label="Customer">
            {record.customer_scope === "All" ? "Semua Customer" :
              values.customers.map((row) => [
                row.level, row.customer_id, row.customer_name, row.branch && (branches[row.branch]?.label || row.branch),
              ].filter(Boolean).join(" · ")).join("\n") || "Pilihan customer tidak tersedia"}
          </Info>
          <Info label="Produk">{record.item_scope === "All" ? "Semua Produk" : record.item_scope === "Selected" ? "Produk Terpilih" : "—"}</Info>
        </dl>
      </section>
      <section className={`${promoPanel} grid gap-4 sm:grid-cols-2`}>
        <div><h2 className="mb-2 font-semibold">Banner</h2><PromoImage value={record.banner} alt="Banner promo" crop={promoImageCrops.banner}
          className="w-full max-w-lg rounded-xl" /></div>
        <div><h2 className="mb-2 font-semibold">Gambar Promo</h2><PromoImage value={record.promo_image} alt="Gambar promo" crop={promoImageCrops.promo_image}
          className="w-full max-w-56 rounded-xl" /></div>
      </section>
      {preview && <PromoPreview promo={record} code={record.name} itemScope={record.item_scope} itemLabel={itemLabel} onClose={() => setPreview(false)} />}
    </>
  );
}

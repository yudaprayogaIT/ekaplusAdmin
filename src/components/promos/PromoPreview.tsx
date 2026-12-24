"use client";

import { useRef, useState, type ReactNode } from "react";
import Image from "next/image";
import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import Tab from "@mui/material/Tab";
import Tabs from "@mui/material/Tabs";
import { FaImage } from "react-icons/fa";
import { FiArrowLeft, FiCalendar, FiCopy, FiCreditCard, FiGift, FiPercent, FiShoppingCart, FiTag, FiTruck } from "react-icons/fi";
import type { ImageCrop } from "@/components/banners/BannerImageEditor";
import { getFilePreviewUrl } from "@/services/fileService";
import { promoTypes, type PromoDraft, type PromoMediaField, type PromoRecord } from "@/types/promo";
import { asText, benefitLabel, isMediaReference, isPromoType, parsePromoDate, promoStatus, toDraft } from "@/utils/promoModel";
import { promoInput } from "./promoStyles";

const previewDate = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta", day: "numeric", month: "short", year: "numeric",
});
const previewNumber = new Intl.NumberFormat("id-ID");
const previewRupiah = new Intl.NumberFormat("id-ID", {
  style: "currency", currency: "IDR", minimumFractionDigits: 0, maximumFractionDigits: 2,
});

export const promoImageCrops = {
  banner: { width: 1290, height: 600, label: "Gambar Banner", fileSuffix: "banner" },
  promo_image: { width: 1080, height: 1080, label: "Gambar Promo", fileSuffix: "promo" },
} satisfies Record<PromoMediaField, ImageCrop>;

export function PromoImage({ value, localUrl, alt, className, crop }: {
  value: unknown;
  localUrl?: string;
  alt: string;
  className: string;
  crop?: Pick<ImageCrop, "width" | "height">;
}) {
  const reference = asText(value).trim();
  const assetPath = reference.startsWith("files/") ? `/${reference}` : reference;
  const url = localUrl ?? (isMediaReference(reference)
    ? (/^https?:\/\//i.test(reference) ? new URL(reference).href : getFilePreviewUrl(assetPath))
    : "");
  const [failed, setFailed] = useState("");
  return (
    <div className={`relative flex items-center justify-center overflow-hidden bg-gray-100 text-gray-400 ${className}`}
      style={crop ? { aspectRatio: `${crop.width} / ${crop.height}` } : undefined}>
      {url && url !== failed ? (
        <Image src={url} alt={alt} fill unoptimized={Boolean(localUrl)} sizes="(max-width: 640px) 90vw, 500px"
          className="object-cover" onError={() => setFailed(url)} />
      ) : (
        <span aria-label={alt} role="img" className="flex items-center gap-2 text-xs">
          <FaImage aria-hidden />{url && crop ? "Gambar tidak dapat dimuat" : ""}
        </span>
      )}
    </div>
  );
}

function previewBenefit(values: PromoDraft, itemLabel?: string) {
  switch (values.promo_type) {
    case "Percentage Discount":
      return { label: "Diskon pembelian", value: `${previewNumber.format(Number(values.discount_percentage))}%`, Icon: FiPercent };
    case "Fixed Discount":
      return { label: "Diskon pembelian", value: previewRupiah.format(Number(values.discount_amount)), Icon: FiTag };
    case "Special Price":
      return { label: "Harga khusus", value: previewRupiah.format(Number(values.special_price)), Icon: FiTag };
    case "Bonus Item":
      return { label: "Hadiah pembelian", value: benefitLabel(values, itemLabel), Icon: FiGift };
    case "Free Shipping":
      return { label: "Ongkos kirim", value: "Gratis Ongkir", Icon: FiTruck };
    case "Other":
      return { label: "Benefit promo", value: "Lihat ketentuan", Icon: FiTag };
    default:
      return null;
  }
}

function PreviewRow({ icon, label, children }: { icon?: ReactNode; label: string; children: ReactNode }) {
  return <div className="flex items-start justify-between gap-3">
    <dt className="flex items-center gap-2 text-slate-600">{icon && <span className="shrink-0 text-red-700">{icon}</span>}{label}</dt>
    <dd className="min-w-0 text-right font-semibold wrap-anywhere">{children}</dd>
  </div>;
}

function DiscountSimulation({ values }: { values: PromoDraft }) {
  const [amount, setAmount] = useState("");
  const [quantity, setQuantity] = useState("");
  const percentage = Number(values.discount_percentage);
  const nominal = Number(values.discount_amount);
  const supportsPercentage = values.promo_type === "Percentage Discount" && percentage > 0 && percentage <= 100;
  const supportsNominal = values.promo_type === "Fixed Discount" && nominal > 0 && Number.isFinite(nominal);

  if (!supportsPercentage && !supportsNominal) {
    return <p className="text-slate-600">Simulasi tersedia untuk Diskon Persentase dan Diskon Nominal setelah nilai diskon diisi.</p>;
  }

  const minimumAmount = Number(values.minimum_purchase_amount);
  const minimumQty = Number(values.minimum_purchase_qty);
  const cap = Number(values.max_discount_amount);
  const subtotal = Number(amount);
  const canEstimate = subtotal > 0 && Number.isFinite(subtotal) && (minimumQty <= 0 || Number(quantity) > 0);
  const meetsMinimum = subtotal >= minimumAmount && Number(quantity) >= minimumQty;
  const rawDiscount = supportsPercentage ? subtotal * (percentage / 100) : nominal;
  const discount = Math.min(subtotal, rawDiscount, supportsPercentage && cap > 0 ? cap : Infinity);

  return (
    <div className="space-y-3">
      <p className="text-slate-600">Masukkan contoh belanja untuk memperkirakan potongan berdasarkan aturan promo di atas.</p>
      <label className="block font-medium">
        Total belanja (Rp)
        <input className={`${promoInput} mt-1`} type="number" min="0" step="any" value={amount}
          onChange={(event) => setAmount(event.target.value)} />
      </label>
      {minimumQty > 0 && <label className="block font-medium">
        Jumlah barang
        <input className={`${promoInput} mt-1`} type="number" min="0" step="any" value={quantity}
          onChange={(event) => setQuantity(event.target.value)} />
      </label>}
      <div aria-live="polite">
        {canEstimate && (meetsMinimum ? <dl className="space-y-2 rounded-xl bg-red-50 p-3">
          <PreviewRow label="Perkiraan potongan">{previewRupiah.format(discount)}</PreviewRow>
          <PreviewRow label="Total setelah diskon">{previewRupiah.format(subtotal - discount)}</PreviewRow>
        </dl> : <p className="rounded-xl bg-amber-50 p-3 text-amber-900">Belanja contoh belum memenuhi minimum pembelian promo.</p>)}
      </div>
    </div>
  );
}

export default function PromoPreview({
  promo, code, itemScope, itemLabel, localUrls, onClose,
}: {
  promo: PromoRecord | PromoDraft;
  code?: string;
  itemScope?: PromoRecord["item_scope"];
  itemLabel?: string;
  localUrls?: Partial<Record<PromoMediaField, string>>;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"terms" | "simulation">("terms");
  const [copyMessage, setCopyMessage] = useState("");
  const codeText = useRef<HTMLDivElement>(null);
  const values = "id" in promo ? toDraft(promo) : promo;
  const benefit = previewBenefit(values, itemLabel);
  const status = promoStatus(promo, Date.now());
  const start = parsePromoDate(values.start_date);
  const end = parsePromoDate(values.end_date);
  const period = start && end && end >= start ? previewDate.formatRange(start, end) : "—";
  const hasBanner = Boolean(localUrls?.banner || values.banner);
  const hasImage = Boolean(localUrls?.promo_image || values.promo_image);
  const maximumDiscount = values.promo_type === "Percentage Discount" ? Number(values.max_discount_amount) : 0;
  const quantity = Number(values.minimum_purchase_qty);
  const perCustomer = Number(values.usage_limit_per_customer);
  const totalUses = Number(values.usage_limit);

  async function copyCode() {
    if (!code) return;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(code);
      } else {
        const selection = window.getSelection();
        if (!selection || !codeText.current) throw new Error();
        const range = document.createRange();
        range.selectNodeContents(codeText.current);
        selection.removeAllRanges();
        selection.addRange(range);
        if (!document.execCommand("copy")) throw new Error();
        selection.removeAllRanges();
      }
      setCopyMessage("Kode disalin");
    } catch {
      setCopyMessage("Kode gagal disalin. Pilih teks kode untuk menyalinnya.");
    }
  }

  return (
    <Dialog open onClose={onClose} fullWidth maxWidth={false} aria-labelledby="promo-preview-title"
      slotProps={{ paper: { sx: { width: 430, maxWidth: "calc(100% - 1rem)", maxHeight: "min(850px, calc(100dvh - 1rem))", m: 1, borderRadius: "1rem" } } }}>
      <DialogTitle sx={{ display: "flex", alignItems: "center", gap: 1.75, px: 1.5, py: 1, color: "#1e293b" }}>
        <button type="button" autoFocus aria-label="Tutup pratinjau" onClick={onClose}
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-full text-slate-800 hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-red-600">
          <FiArrowLeft aria-hidden />
        </button>
        <span id="promo-preview-title" className="text-base font-bold">Detail Promo</span>
      </DialogTitle>
      <DialogContent sx={{ px: 1.5, pb: 2, color: "#1e293b" }}>
        {(hasBanner || hasImage) && <PromoImage
          value={hasBanner ? values.banner : values.promo_image}
          localUrl={hasBanner ? localUrls?.banner : localUrls?.promo_image}
          alt={hasBanner ? "Banner promo" : "Gambar promo"} crop={promoImageCrops.banner} className="rounded-xl"
        />}
        <div className="space-y-2 px-1 pt-3">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold tracking-wide">
            <span className={`inline-flex items-center gap-1.5 ${status === "Berlangsung" ? "text-emerald-700" : status === "Terjadwal" ? "text-amber-700" : "text-slate-500"}`}>
              <span className="size-1.5 rounded-full bg-current" aria-hidden />{status === "Berlangsung" ? "Aktif" : status}
            </span>
            {isPromoType(values.promo_type) && <span className="text-slate-600">{promoTypes[values.promo_type]}</span>}
          </div>
          <h3 className="text-base leading-tight font-bold wrap-anywhere">{values.promo_name || "Nama promo"}</h3>
          <p className="text-sm leading-snug wrap-anywhere whitespace-pre-wrap text-slate-600">{values.description || "Deskripsi promo"}</p>
          {benefit && <div className="mt-3 flex items-center gap-2 bg-red-50 px-3 py-2.5 text-sm font-medium">
            <benefit.Icon aria-hidden className="shrink-0 text-red-700" />
            <span>{benefit.label}</span>
            <span className="ml-auto min-w-0 text-right text-lg font-bold wrap-anywhere text-red-700">{benefit.value}</span>
          </div>}
          <dl className="mt-3 space-y-2 border-t border-slate-200 pt-4 text-[0.8125rem]">
            <PreviewRow icon={<FiCalendar aria-hidden />} label="Periode promo">{period}</PreviewRow>
            {Number(values.minimum_purchase_amount) > 0 && <PreviewRow icon={<FiShoppingCart aria-hidden />} label="Minimal pembelian">{previewRupiah.format(Number(values.minimum_purchase_amount))}</PreviewRow>}
            {quantity > 0 && <PreviewRow icon={<FiShoppingCart aria-hidden />} label="Minimal kuantitas">{previewNumber.format(quantity)}</PreviewRow>}
            {maximumDiscount > 0 && <PreviewRow icon={<FiCreditCard aria-hidden />} label="Maksimal diskon">{previewRupiah.format(maximumDiscount)}</PreviewRow>}
          </dl>
        </div>
        <Tabs value={tab} onChange={(_, next: typeof tab) => setTab(next)} variant="fullWidth" aria-label="Informasi promo"
          sx={{ mt: 2, mb: 1.25, minHeight: 0, p: 0.5, border: "1px solid #e2e8f0", borderRadius: 99, bgcolor: "#f8fafc",
            "& .MuiTabs-indicator": { display: "none" },
            "& .MuiTab-root": { px: 0.5, minWidth: 0, minHeight: 46, borderRadius: 99, color: "#475569", fontFamily: "inherit", fontSize: 13, fontWeight: 600, letterSpacing: 0, textTransform: "none" },
            "& .MuiTab-root.Mui-selected": { bgcolor: "white", color: "#b91c1c" },
            "& .MuiTab-root.Mui-focusVisible": { outline: "2px solid #b91c1c", outlineOffset: -2 },
          }}>
          <Tab id="promo-preview-terms-tab" aria-controls="promo-preview-terms" value="terms" label="Ketentuan Promo" />
          <Tab id="promo-preview-simulation-tab" aria-controls="promo-preview-simulation" value="simulation" label="Simulasi Diskon" />
        </Tabs>
        <section id="promo-preview-terms" role="tabpanel" aria-labelledby="promo-preview-terms-tab" hidden={tab !== "terms"}
          className="space-y-3 rounded-2xl border border-slate-200 p-3 text-sm">
          <h4 className="font-bold">Ketentuan Promo</h4>
          <ul className="list-disc space-y-1.5 pl-5 leading-snug text-slate-600">
            <li>{values.branch_scope === "All" ? "Berlaku di semua cabang" : "Berlaku di cabang terpilih"}</li>
            {itemScope && <li>{itemScope === "All" ? "Berlaku untuk semua produk" : "Berlaku untuk produk terpilih"}</li>}
            {values.customer_scope === "Selected" && <li>Berlaku untuk pelanggan terpilih</li>}
            {perCustomer > 0 && <li>Maks. {previewNumber.format(perCustomer)} kali per pelanggan</li>}
            {totalUses > 0 && <li>Batas penggunaan total {previewNumber.format(totalUses)} kali</li>}
            <li>{values.is_combinable ? "Dapat digabung dengan promo lain" : "Tidak dapat digabung dengan promo lain"}</li>
          </ul>
          {values.terms_and_conditions && <p className="leading-snug wrap-anywhere whitespace-pre-wrap text-slate-600">{values.terms_and_conditions}</p>}
        </section>
        <section id="promo-preview-simulation" role="tabpanel" aria-labelledby="promo-preview-simulation-tab" hidden={tab !== "simulation"}
          className="rounded-2xl border border-slate-200 p-3 text-sm">
          <DiscountSimulation values={values} />
        </section>
      </DialogContent>
      <div className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-200 px-4 py-3 text-sm text-slate-800">
        <div className="min-w-0">
          <div className="text-xs text-slate-600">Kode promo</div>
          <div ref={codeText} className="font-bold wrap-anywhere">{code || "Dibuat setelah promo disimpan"}</div>
          {copyMessage && copyMessage !== "Kode disalin" && <p role="status" className="mt-1 text-xs text-red-700">{copyMessage}</p>}
        </div>
        {code && <button type="button" onClick={() => void copyCode()}
          className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-xl bg-red-700 px-3 text-sm font-semibold text-white hover:bg-red-800 focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-2">
          <FiCopy aria-hidden /><span aria-live="polite">{copyMessage === "Kode disalin" ? "Kode disalin" : "Salin kode"}</span>
        </button>}
      </div>
    </Dialog>
  );
}

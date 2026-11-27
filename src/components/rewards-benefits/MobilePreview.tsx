"use client";

import { useState } from "react";
import { FaEyeSlash, FaLocationDot, FaMobileScreen } from "react-icons/fa6";
import type { DemoRecord } from "@/types/rewardsBenefits";

const idr = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });

export default function MobilePreview({ kind, value }: { kind: "program" | "promo" | "voucher" | "reward"; value: DemoRecord }) {
  const [detail, setDetail] = useState(false);
  const title = String(value.program_name || value.promo_name || value.voucher_name || value.reward_name || "Judul belum diisi");
  const description = String(value.short_description || value.description || "Deskripsi akan tampil di sini.");
  const firstTarget = Array.isArray(value.targets) ? (value.targets[0] as DemoRecord | undefined) : undefined;
  const benefit = kind === "promo" ? (value.discount_percent ? `Diskon ${value.discount_percent}%` : value.discount_amount ? idr.format(Number(value.discount_amount)) : "Manfaat belum diatur") : kind === "reward" ? `${Number(value.point_required || 0).toLocaleString("id-ID")} poin` : kind === "voucher" ? (value.face_value ? idr.format(Number(value.face_value)) : String(value.voucher_type || "Manfaat belum diatur")) : String(value.target_reward_name || firstTarget?.reward_name || "Hadiah belum diatur");
  const location = kind === "promo" ? "Home → Promo Spesial" : kind === "program" ? "Home → Program" : kind === "reward" ? "Tukar Poin" : "Voucher → Tersedia";
  const status = String(value.status || "DRAFT");
  const published = status === "ACTIVE";
  const visible = published && Boolean(value.is_public ?? 1);

  const periodEnd = value.end_date ? String(value.end_date) : value.valid_days ? `${String(value.valid_days)} hari sejak terbit` : "belum diatur";
  return <aside className="sticky top-0 rounded-3xl bg-slate-950 p-3 shadow-xl">
    <div className="mb-3 flex items-center justify-between px-1 text-xs text-white"><span className="inline-flex items-center gap-1.5"><FaMobileScreen /> Preview Mobile</span><span className={`rounded-full px-2 py-1 ${published ? "bg-emerald-400/20 text-emerald-200" : "bg-amber-400/20 text-amber-200"}`}>{published ? "aktif di katalog" : "belum dipublikasikan"}</span></div>
    <div className="min-h-[500px] overflow-hidden rounded-[1.5rem] bg-gray-50">
      <div className="bg-[#7f1d2d] px-4 pb-5 pt-7 text-white"><p className="text-xs opacity-75">Ekaplus Mobile</p><h3 className="mt-1 font-bold">{detail ? "Detail" : location}</h3></div>
      <div className="p-4"><div className="mb-3 flex rounded-xl bg-gray-200 p-1 text-xs"><button type="button" onClick={() => setDetail(false)} className={`flex-1 rounded-lg px-2 py-1.5 ${!detail ? "bg-white font-semibold shadow" : ""}`}>Kartu</button><button type="button" onClick={() => setDetail(true)} className={`flex-1 rounded-lg px-2 py-1.5 ${detail ? "bg-white font-semibold shadow" : ""}`}>Detail</button></div>
        <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm"><div className="h-28 bg-gradient-to-br from-red-100 via-rose-50 to-amber-100" /><div className="p-4"><p className="text-xs font-semibold uppercase tracking-wide text-[#9f1239]">{kind === "reward" ? "Tukar Poin" : kind}</p><h4 className="mt-1 font-bold text-gray-900">{title}</h4><p className="mt-2 text-sm font-semibold text-[#9f1239]">{benefit}</p>{detail ? <><p className="mt-3 text-xs leading-5 text-gray-600">{description}</p><p className="mt-3 text-xs text-gray-500">Periode: {String(value.start_date || "belum diatur")} – {periodEnd}</p></> : null}</div></div>
        <div className={`mt-3 rounded-xl p-3 text-xs ${visible ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}><p className="flex items-center gap-2 font-semibold"><FaLocationDot /> PT ABC · Bogor</p><p className="mt-1">{visible ? "Tampil dan eligible berdasarkan konteks demo." : !published ? "Tidak tampil: master masih draft atau tidak aktif." : "Tidak tampil untuk pelanggan: visibilitas publik dimatikan."}</p></div>
        <div className="mt-3 rounded-xl bg-gray-100 p-3 text-xs text-gray-500"><p className="flex items-center gap-2 font-semibold"><FaEyeSlash /> Khusus internal</p><p className="mt-1">Budget, estimasi biaya, margin, dan audit tidak ditampilkan ke pelanggan.</p></div>
      </div>
    </div>
  </aside>;
}

"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { FaArrowRight, FaCheck, FaCircleExclamation, FaGift, FaMedal, FaTags, FaTicket } from "react-icons/fa6";
import { useAuth } from "@/contexts/AuthContext";
import { createRewardsRepository } from "@/services/rewards";
import { REWARDS_DEMO_CHANGE_EVENT } from "@/services/rewards/mockRepository";
import RewardsModuleShell from "./RewardsModuleShell";
import { rewardsNavigation } from "./navigation";
import { usePromoAccess } from "@/components/promos/promoAccess";

type Snapshot = {
  redemptionPending: number;
  awardPending: number;
  usageProcessing: number;
  activeRules: number;
  activePeriods: number;
  levels: number;
  pointTemplates: number;
  directTemplates: number;
};

const empty: Snapshot = { redemptionPending: 0, awardPending: 0, usageProcessing: 0, activeRules: 0, activePeriods: 0, levels: 0, pointTemplates: 0, directTemplates: 0 };

export default function RewardsOverviewPage() {
  const { token, hasPermission, hasRole } = useAuth();
  const canManagePromo = usePromoAccess();
  const repository = useMemo(() => createRewardsRepository(token), [token]);
  const [snapshot, setSnapshot] = useState<Snapshot>(empty);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const can = useCallback((permission: string) => hasRole("demo") || hasPermission(permission), [hasPermission, hasRole]);

  const count = useCallback(async (resource: string, status?: string, filters?: Record<string, string>) => {
    const result = await repository.list(resource, { page: 1, perPage: 1, status, filters });
    return result.total;
  }, [repository]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [redemptionPending, awardPending, awardVerification, usageReserved, usageProcessing, activeRules, activePeriods, levels, pointTemplates, directTemplates] = await Promise.all([
        count("loyalty_redemption", "PENDING"), count("program_award", "APPROVED"), count("program_award", "PENDING_VERIFICATION"),
        count("voucher_usage", "RESERVED"), count("voucher_usage", "PROCESSING"), count("loyalty_rule", "ACTIVE"), count("loyalty_period", "ACTIVE"),
        count("loyalty_level"), count("voucher_template", "ACTIVE", { distribution_mode: "POINT_REDEMPTION" }),
        count("voucher_template", "ACTIVE", { distribution_mode: "DIRECT" }),
      ]);
      setSnapshot({ redemptionPending, awardPending: awardPending + awardVerification, usageProcessing: usageReserved + usageProcessing, activeRules, activePeriods, levels, pointTemplates, directTemplates });
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Ringkasan belum dapat dimuat.");
    } finally { setLoading(false); }
  }, [count]);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => { const listener = () => void load(); window.addEventListener(REWARDS_DEMO_CHANGE_EVENT, listener); return () => window.removeEventListener(REWARDS_DEMO_CHANGE_EVENT, listener); }, [load]);

  const allowedDestination = (group: string) => rewardsNavigation.find((item) => item.group === group && (
    item.href === "/promos" ? canManagePromo("read") : can(item.permission)
  ))?.href;
  const modules = [
    { title: "Program", description: "Atur program pencapaian, peserta, dan penyerahan hadiah langsung.", group: "program", icon: FaMedal },
    { title: "Promo", description: "Kelola diskon, harga khusus, dan manfaat langsung transaksi.", group: "promo", icon: FaTags },
    { title: "Loyalty Point", description: "Atur perolehan poin, katalog penukaran, saldo, dan approval.", group: "loyalty", icon: FaGift },
    { title: "Voucher", description: "Kelola template, distribusi, kepemilikan, dan penggunaan voucher.", group: "voucher", icon: FaTicket },
  ].map((item) => ({ ...item, destination: allowedDestination(item.group) })).filter((item) => Boolean(item.destination));

  const queues = [
    { label: "Penukaran menunggu persetujuan", count: snapshot.redemptionPending, href: "/loyalty/redemptions?status=PENDING", permission: "loyalty_redemption.read" },
    { label: "Hadiah menunggu verifikasi atau penyerahan", count: snapshot.awardPending, href: "/programs/awards?status=PENDING_VERIFICATION", permission: "program_award.read" },
    { label: "Penggunaan voucher sedang diproses", count: snapshot.usageProcessing, href: "/vouchers/usages?status=RESERVED", permission: "voucher_usage.read" },
  ].filter((item) => can(item.permission));

  const setup = [
    { label: "Aturan poin aktif", ready: snapshot.activeRules > 0, href: "/loyalty/rules", permission: "loyalty_rule.read" },
    { label: "Periode poin aktif", ready: snapshot.activePeriods > 0, href: "/loyalty/periods", permission: "loyalty_period.read" },
    { label: "Level membership tersedia", ready: snapshot.levels > 0, href: "/loyalty/levels", permission: "loyalty_level.read" },
    { label: "Template POINT_REDEMPTION aktif", ready: snapshot.pointTemplates > 0, href: "/vouchers?channel=POINT_REDEMPTION", permission: "voucher_template.read" },
    { label: "Template DIRECT aktif", ready: snapshot.directTemplates > 0, href: "/vouchers?channel=DIRECT", permission: "voucher_template.read" },
  ];

  return <RewardsModuleShell page="overview"><div className="space-y-6">
    <header><p className="text-xs font-semibold uppercase tracking-widest text-red-600">Pusat pekerjaan</p><h1 className="mt-1 text-2xl font-bold text-gray-900">Rewards & Benefits — Apa yang ingin Anda kelola hari ini?</h1><p className="mt-2 text-sm text-gray-500">Pilih alur kerja, lihat antrean operasional, dan periksa kesiapan konfigurasi.</p></header>

    <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">{modules.map((item) => <article key={item.title} className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"><item.icon className="h-6 w-6 text-red-600" /><h2 className="mt-4 font-bold text-gray-900">{item.title}</h2><p className="mt-2 min-h-10 text-sm text-gray-500">{item.description}</p><Link href={item.destination!} className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-red-600 hover:text-red-700">Kelola <FaArrowRight className="h-3 w-3" /></Link></article>)}</section>

    <section className="grid gap-5 xl:grid-cols-2">
      <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"><h2 className="font-bold text-gray-900">Perlu ditindaklanjuti</h2><p className="mt-1 text-sm text-gray-500">Antrean operasional dari seluruh dataset, bukan hanya halaman pertama.</p>
        {loading ? <div className="mt-4 h-32 animate-pulse rounded-xl bg-gray-100" /> : error ? <div className="mt-4 rounded-xl bg-red-50 p-4 text-sm text-red-700">{error} <button onClick={() => void load()} className="font-semibold underline">Coba lagi</button></div> : queues.length ? <div className="mt-4 divide-y divide-gray-100">{queues.map((item) => <Link key={item.label} href={item.href} className="flex items-center justify-between gap-3 py-3 text-sm hover:text-red-700"><span>{item.label}</span><span className="rounded-full bg-amber-50 px-2.5 py-1 font-bold text-amber-700">{item.count}</span></Link>)}</div> : <p className="mt-4 text-sm text-gray-500">Tidak ada antrean yang dapat Anda akses.</p>}
      </div>
      <div className="rounded-2xl border border-gray-100 bg-white p-5 shadow-sm"><h2 className="font-bold text-gray-900">Panduan mulai</h2><p className="mt-1 text-sm text-gray-500">Status dihitung dari konfigurasi aktual. Promo dan Program tetap dapat dikerjakan secara independen.</p><div className="mt-4 space-y-2">{setup.map((item) => <div key={item.label} className="flex items-center justify-between gap-3 rounded-xl bg-gray-50 px-3 py-2.5"><span className="flex items-center gap-2 text-sm text-gray-700">{item.ready ? <FaCheck className="text-emerald-600" /> : <FaCircleExclamation className="text-amber-500" />}{item.label}</span>{can(item.permission) ? <Link href={item.href} className="text-xs font-semibold text-red-600">{item.ready ? "Lihat" : "Atur"}</Link> : <span className="text-xs text-gray-400">Hubungi petugas</span>}</div>)}</div></div>
    </section>

    <section><h2 className="mb-3 font-bold text-gray-900">Aksi cepat</h2><div className="flex flex-wrap gap-2">{[
      ["Buat Program", "/programs?create=1", "program.create"], ["Buat Promo", "/promos?create=1", "promo.create"], ["Tambah Katalog Penukaran", "/loyalty/rewards?create=1", "loyalty_reward.create"], ["Buat Voucher", "/vouchers?create=1", "voucher_template.create"],
    ].filter((item) => item[2] === "promo.create"
      ? canManagePromo("read") && canManagePromo("create")
      : can(item[2])).map((item) => <Link key={item[0]} href={item[1]} className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700">{item[0]}</Link>)}</div></section>
  </div></RewardsModuleShell>;
}

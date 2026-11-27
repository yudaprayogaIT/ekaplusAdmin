"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FaEye, FaMagnifyingGlass, FaPen, FaPlus, FaRotate } from "react-icons/fa6";
import { useAuth } from "@/contexts/AuthContext";
import { createRewardsRepository } from "@/services/rewards";
import { REWARDS_DEMO_CHANGE_EVENT } from "@/services/rewards/mockRepository";
import type { DemoRecord } from "@/types/rewardsBenefits";
import EntityTable from "@/components/entity-management/EntityTable";
import RewardsFormModal from "./RewardsFormModal";
import MobilePreview from "./MobilePreview";
import { rewardsWizardDefinitions } from "./wizardDefinitions";
import { rewardsPageConfigs, type ActionConfig, type ColumnConfig } from "./pageConfigs";

const idr = new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", maximumFractionDigits: 0 });
const number = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 2 });

function display(value: unknown, column: ColumnConfig): React.ReactNode {
  if (value === null || value === undefined || value === "") return <span className="text-gray-400">—</span>;
  if (column.format === "currency") return idr.format(Number(value));
  if (column.format === "number") return number.format(Number(value));
  if (column.format === "percent") return `${number.format(Number(value))}%`;
  if (column.format === "date") return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeZone: "Asia/Jakarta" }).format(new Date(`${String(value).slice(0, 10)}T00:00:00+07:00`));
  if (column.format === "datetime") return new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" }).format(new Date(String(value)));
  if (column.format === "status") {
    const status = String(value);
    const tone = /ACTIVE|AVAILABLE|SUCCESS|COMPLETED|FULFILLED|APPLIED|OPEN/.test(status)
      ? "bg-emerald-50 text-emerald-700"
      : /REJECTED|FAILED|REVOKED|REVERSED/.test(status)
        ? "bg-red-50 text-red-700"
        : /PENDING|RESERVED|PROCESSING|IN_PROGRESS/.test(status)
          ? "bg-amber-50 text-amber-700"
          : "bg-gray-100 text-gray-600";
    return <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${tone}`}>{status.replaceAll("_", " ")}</span>;
  }
  if (typeof value === "boolean") return value ? "Ya" : "Tidak";
  return String(value);
}

function actionVisible(action: ActionConfig, row: DemoRecord) {
  return !action.statuses || action.statuses.includes(String(row.status || ""));
}

const detailLabels: Record<string, string> = {
  name: "Kode", status: "Status", program_name: "Nama program", promo_name: "Nama promo",
  reward_name: "Nama reward", voucher_name: "Nama voucher", short_description: "Deskripsi singkat",
  program_type: "Jenis program", promo_type: "Jenis promo", voucher_type: "Jenis voucher",
  start_date: "Tanggal mulai", end_date: "Tanggal selesai", participation_mode: "Cara ikut",
  is_public: "Ditampilkan ke pelanggan", target_threshold: "Target omzet", target_reward_name: "Hadiah",
  threshold: "Target", reward_quantity: "Jumlah hadiah", estimated_cost: "Estimasi biaya",
  metric: "Dasar perhitungan", sequence: "Urutan", targets: "Target dan hadiah", items: "Produk",
  branches: "Cabang", customers: "Pelanggan", levels: "Level membership", details: "Rincian",
};

function hasDetailValue(value: unknown): boolean {
  if (value === null || value === undefined || value === "") return false;
  if (Array.isArray(value)) return value.some(hasDetailValue);
  if (typeof value === "object") return Object.values(value as Record<string, unknown>).some(hasDetailValue);
  return true;
}

function detailLabel(key: string) {
  return detailLabels[key] || key.replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function detailValue(key: string, value: unknown) {
  if (/^(is_|allow_|requires_|featured|disabled)/.test(key)) return Boolean(value) ? "Ya" : "Tidak";
  if (/(amount|cost|price|budget|actual_value)$/.test(key) && typeof value === "number") return idr.format(value);
  if (typeof value === "string" && /^[A-Z][A-Z_]+$/.test(value)) return value.replaceAll("_", " ");
  return String(value);
}

function DetailFields({ record, nested = false }: { record: Record<string, unknown>; nested?: boolean }) {
  const hidden = new Set(["id", "voucher_code", "updated_at", "action_note"]);
  const entries = Object.entries(record).filter(([key, value]) => !hidden.has(key) && hasDetailValue(value));
  const primitive = entries.filter(([, value]) => !Array.isArray(value) && typeof value !== "object");
  const complex = entries.filter(([, value]) => Array.isArray(value) || (value !== null && typeof value === "object"));
  return <div className={nested ? "space-y-3" : "space-y-5"}>
    {primitive.length ? <dl className="grid gap-3 sm:grid-cols-2">{primitive.map(([key, value]) => <div key={key} className="rounded-xl bg-gray-50 p-3"><dt className="text-xs font-semibold uppercase tracking-wide text-gray-400">{detailLabel(key)}</dt><dd className="mt-1 break-words text-sm text-gray-800">{detailValue(key, value)}</dd></div>)}</dl> : null}
    {complex.map(([key, value]) => {
      const values = Array.isArray(value) ? value : [value];
      return <section key={key}><h3 className="mb-2 text-sm font-bold text-gray-800">{detailLabel(key)}</h3><div className="space-y-3">{values.filter(hasDetailValue).map((item, index) => typeof item === "object" && item !== null ? <div key={index} className="rounded-2xl border border-gray-100 p-3"><DetailFields record={item as Record<string, unknown>} nested /></div> : <div key={index} className="rounded-xl bg-gray-50 p-3 text-sm text-gray-800">{String(item)}</div>)}</div></section>;
    })}
  </div>;
}

export default function RewardsBenefitsPage({ page }: { page: keyof typeof rewardsPageConfigs }) {
  const config = rewardsPageConfigs[page];
  const searchParams = useSearchParams();
  const { token, hasPermission, hasRole } = useAuth();
  const repository = useMemo(() => createRewardsRepository(token), [token]);
  const [rows, setRows] = useState<DemoRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [pageNumber, setPageNumber] = useState(1);
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [selected, setSelected] = useState<DemoRecord | null>(null);
  const [editing, setEditing] = useState<DemoRecord | null | undefined>(undefined);
  const [missingRedemptionTemplate, setMissingRedemptionTemplate] = useState(false);
  const perPage = 25;
  const routeFilters = useMemo(() => {
    const filters: Record<string, string | number> = {};
    const program = searchParams.get("program");
    const promo = searchParams.get("promo");
    const template = searchParams.get("template");
    const redemption = searchParams.get("redemption");
    if (program) filters.program_id = Number(program);
    if (promo) filters.promo_id = Number(promo);
    if (template) filters.voucher_template_id = Number(template);
    if (redemption) { filters.source_type = "LOYALTY_REDEMPTION"; filters.source_id = Number(redemption); }
    return filters;
  }, [searchParams]);

  const formInitial = useMemo(() => {
    if (editing === null) {
      return {
        distribution_mode: searchParams.get("channel") || undefined,
        voucher_template_id: searchParams.get("template") ? Number(searchParams.get("template")) : undefined,
      };
    }
    if (!editing) return null;
    const value = { ...editing };
    if (config.resource === "program" && Array.isArray(editing.targets)) {
      const target = (editing.targets as DemoRecord[])[0] || {};
      value.target_threshold = target.threshold;
      value.target_reward_name = target.reward_name;
      value.target_estimated_cost = target.estimated_cost;
    }
    if (config.resource === "promo" && Array.isArray(editing.items)) {
      const item = (editing.items as DemoRecord[])[0] || {};
      value.item_ref = item.item_ref;
      value.uom = item.uom;
    }
    if (config.resource === "loyalty_rule" && Array.isArray(editing.details)) {
      const detail = (editing.details as DemoRecord[])[0] || {};
      value.sales_account = detail.sales_account;
      value.standard_divider = detail.standard_divider;
    }
    return value;
  }, [editing, config.resource, searchParams]);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await repository.list(config.resource, { page: pageNumber, perPage, search, status, filters: routeFilters });
      setRows(result.rows);
      setTotal(result.total);
      if (config.resource === "loyalty_reward") {
        const templates = await repository.list("voucher_template", { page: 1, perPage: 1, status: "ACTIVE", filters: { distribution_mode: "POINT_REDEMPTION" } });
        setMissingRedemptionTemplate(templates.total === 0);
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Data gagal dimuat.");
    } finally {
      setLoading(false);
    }
  }, [repository, config.resource, pageNumber, search, status, routeFilters]);

  useEffect(() => { void load(); }, [load]);
  useEffect(() => {
    const requestedStatus = searchParams.get("status");
    if (requestedStatus) setStatus(requestedStatus);
    if (searchParams.get("create") === "1" && !config.readOnly && config.fields) setEditing(null);
  }, [config.fields, config.readOnly, searchParams]);
  useEffect(() => {
    const listener = () => { void load(); };
    window.addEventListener(REWARDS_DEMO_CHANGE_EVENT, listener);
    return () => window.removeEventListener(REWARDS_DEMO_CHANGE_EVENT, listener);
  }, [load]);

  const can = (action: string) => {
    if (hasRole("demo")) return true;
    if (config.special === "distribution" && action === "create") return hasPermission("customer_voucher.distribute");
    if (config.special === "usage" && action === "create") return hasPermission("voucher_usage.validate");
    return hasPermission(`${config.resource}.${action}`);
  };

  const save = async (payload: DemoRecord) => {
    setBusy(true);
    try {
      const writable = { ...payload };
      if (config.resource === "program" && writable.target_threshold) {
        writable.targets = [{
          id: Array.isArray(editing?.targets) ? (editing.targets as DemoRecord[])[0]?.id : undefined,
          sequence: 1,
          metric: "NET_SALES",
          threshold: Number(writable.target_threshold),
          reward_name: writable.target_reward_name,
          estimated_cost: Number(writable.target_estimated_cost ?? (Array.isArray(editing?.targets) ? (editing.targets as DemoRecord[])[0]?.estimated_cost : 0) ?? 0),
        }];
        delete writable.target_threshold;
        delete writable.target_reward_name;
        delete writable.target_estimated_cost;
      }
      if (config.resource === "promo" && writable.item_ref) {
        writable.items = [{ item_ref: writable.item_ref, uom: writable.uom, role: "QUALIFYING" }];
        delete writable.item_ref;
        delete writable.uom;
      }
      if (config.resource === "loyalty_rule" && writable.sales_account) {
        writable.details = [{ sales_account: writable.sales_account, standard_divider: Number(writable.standard_divider) }];
        delete writable.sales_account;
        delete writable.standard_divider;
      }
      const result = await repository.save(config.resource, writable, editing?.id);
      setMessage(result.message);
      setEditing(undefined);
      await load();
    } finally {
      setBusy(false);
    }
  };

  const runAction = async (action: string, row: DemoRecord) => {
    if (!can(action)) return;
    const destructive = ["delete", "reject", "deactivate", "release", "reverse", "revoke"].includes(action);
    if (destructive && !window.confirm(`${action.toUpperCase()} data ini?`)) return;
    let reason: string | null = null;
    if (["reject", "release", "reverse", "revoke", "fulfill"].includes(action)) {
      reason = window.prompt(action === "fulfill" ? "Masukkan referensi bukti penerimaan:" : "Masukkan alasan:");
      if (!reason) return;
    }
    setBusy(true);
    setError("");
    try {
      const result = action === "delete"
        ? await repository.remove(config.resource, row.id as string | number)
        : await repository.action(config.resource, action, {
            id: row.id,
            customer_voucher_id: row.customer_voucher_id,
            reason,
            evidence_ref: action === "fulfill" ? reason : undefined,
            idempotency_key: crypto.randomUUID(),
          });
      setMessage(result.message);
      setSelected(null);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Action gagal.");
    } finally {
      setBusy(false);
    }
  };

  const specialCreate = async () => {
    if (config.special === "distribution") {
      const template = window.prompt("ID template voucher DIRECT:");
      const gpid = window.prompt("ID GP penerima:");
      const quantity = window.prompt("Jumlah voucher:", "1");
      if (!template || !gpid || !quantity) return;
      setBusy(true);
      try {
        const result = await repository.action(config.resource, "distribute", {
          voucher_template_id: Number(template), recipients: [{ gpid: Number(gpid), quantity: Number(quantity) }], reason: "APPRECIATION", idempotency_key: crypto.randomUUID(),
        });
        setMessage(result.message);
        await load();
      } catch (cause) { setError(cause instanceof Error ? cause.message : "Distribusi gagal."); }
      finally { setBusy(false); }
      return;
    }
    if (config.special === "usage") {
      const code = window.prompt("Masukkan kode voucher:");
      if (!code) return;
      setBusy(true);
      try {
        const validated = await repository.action<DemoRecord>(config.resource, "validate", { voucher_code: code });
        if (!window.confirm(`${validated.message}. Reservasi sekarang?`)) return;
        const documentId = window.prompt("Referensi Sales Order demo:", "DEMO-SO-BGR-NEW");
        if (!documentId) return;
        const result = await repository.action(config.resource, "reserve", { voucher_code: code, bcid: 930001, branch_id: 940001, source_doc_type: "Sales Order", source_doc_id: documentId, idempotency_key: crypto.randomUUID() });
        setMessage(result.message);
        await load();
      } catch (cause) { setError(cause instanceof Error ? cause.message : "Validasi voucher gagal."); }
      finally { setBusy(false); }
    }
  };

  const rowActions = (row: DemoRecord) => (
    <div className="flex min-w-max items-center gap-1" onClick={(event) => event.stopPropagation()}>
      <button onClick={() => setSelected(row)} className="rounded-lg p-2 text-gray-500 hover:bg-gray-100" title="Detail"><FaEye /></button>
      {!config.readOnly && config.fields && (!row.status || row.status === "DRAFT") && can("update") ? <button onClick={() => setEditing(row)} className="rounded-lg p-2 text-blue-600 hover:bg-blue-50" title="Edit"><FaPen /></button> : null}
      {config.actions?.filter((action) => actionVisible(action, row) && can(action.key)).map((action) => (
        <button key={action.key} disabled={busy} onClick={() => void runAction(action.key, row)} className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold ${action.tone === "danger" ? "bg-red-50 text-red-700 hover:bg-red-100" : action.tone === "primary" ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100" : "bg-gray-100 text-gray-700 hover:bg-gray-200"}`}>{action.label}</button>
      ))}
    </div>
  );

  const columns = [
    ...config.columns.map((column) => ({ key: column.key, header: column.label, render: (row: DemoRecord) => <span className="whitespace-nowrap text-sm text-gray-700">{display(row[column.key], column)}</span> })),
    { key: "actions", header: "Tindakan", render: rowActions },
  ];

  const contextualAction = selected ? (() => {
    if (config.resource === "program" && selected.status === "ACTIVE") return { href: `/programs/participants?program=${selected.id}`, label: "Pantau Pencapaian" };
    if (config.resource === "promo" && selected.status === "ACTIVE") return { href: `/promos/applications?promo=${selected.id}`, label: "Lihat Penggunaan Promo" };
    if (config.resource === "voucher_template" && selected.distribution_mode === "DIRECT") return { href: `/vouchers/distributions?template=${selected.id}`, label: "Distribusikan ke Pelanggan" };
    if (config.resource === "voucher_template" && selected.distribution_mode === "POINT_REDEMPTION") return { href: `/loyalty/rewards?create=1&template=${selected.id}`, label: "Tambahkan ke Katalog Penukaran" };
    if (config.resource === "loyalty_redemption" && selected.status === "COMPLETED") return { href: `/vouchers/customers?redemption=${selected.id}`, label: "Lihat Voucher Hasil Penukaran" };
    return null;
  })() : null;
  const detailPreviewKind = rewardsWizardDefinitions[config.resource]?.preview;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><p className="mb-1 text-xs font-semibold uppercase tracking-widest text-red-600">Rewards & Benefits</p><h1 className="text-2xl font-bold text-gray-900">{config.title}</h1><p className="mt-1 text-sm text-gray-500">{config.description}</p></div>
        {config.createLabel && can("create") ? <button disabled={busy} onClick={() => config.special ? void specialCreate() : setEditing(null)} className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-red-700 disabled:opacity-50"><FaPlus />{config.createLabel}</button> : null}
      </div>

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-gray-100 bg-white p-3 shadow-sm">
        <label className="relative min-w-[240px] flex-1"><FaMagnifyingGlass className="absolute left-3 top-3.5 text-gray-400" /><input value={search} onChange={(event) => { setSearch(event.target.value); setPageNumber(1); }} placeholder="Cari kode, nama, GP, atau referensi..." className="w-full rounded-xl border border-gray-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-red-400" /></label>
        <select value={status} onChange={(event) => { setStatus(event.target.value); setPageNumber(1); }} className="rounded-xl border border-gray-200 px-3 py-2.5 text-sm"><option value="">Semua status</option>{["DRAFT", "ACTIVE", "INACTIVE", "PENDING", "PENDING_VERIFICATION", "APPROVED", "PROCESSING", "IN_PROGRESS", "RESERVED", "COMPLETED", "FULFILLED", "AVAILABLE", "USED", "RELEASED", "REVERSED", "REVOKED", "REJECTED", "CANCELLED", "EXPIRED", "FAILED"].map((item) => <option key={item}>{item}</option>)}</select>
        <button onClick={() => void load()} className="rounded-xl border border-gray-200 p-3 text-gray-500 hover:bg-gray-50" title="Refresh"><FaRotate className={loading ? "animate-spin" : ""} /></button>
      </div>

      {config.resource === "loyalty_reward" && missingRedemptionTemplate ? <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"><div><p className="font-semibold">Master Voucher POINT_REDEMPTION belum tersedia</p><p className="mt-1 text-amber-700">Katalog baru memerlukan template voucher aktif yang kompatibel.</p></div>{can("create") ? <Link href="/vouchers?create=1&channel=POINT_REDEMPTION" className="rounded-xl bg-white px-4 py-2 font-semibold text-amber-800 shadow-sm">Buat Master Voucher</Link> : <span className="text-xs">Hubungi petugas yang berwenang.</span>}</div> : null}

      {message ? <div className="flex items-center justify-between rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800"><span>{message}</span><button onClick={() => setMessage("")} aria-label="Tutup">×</button></div> : null}
      {error ? <div className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error} <button onClick={() => void load()} className="font-semibold underline">Coba lagi</button></div> : null}

      {loading ? <div className="h-64 animate-pulse rounded-3xl bg-gray-100" /> : rows.length ? (
        <EntityTable columns={columns} rows={rows} getRowKey={(row) => String(row.id)} onRowClick={setSelected} footer={<><span>{total} data · {perPage} per halaman</span><div className="flex gap-2"><button disabled={pageNumber === 1} onClick={() => setPageNumber((value) => value - 1)} className="rounded-lg border px-3 py-1 disabled:opacity-40">Sebelumnya</button><span className="px-2 py-1">{pageNumber}</span><button disabled={pageNumber * perPage >= total} onClick={() => setPageNumber((value) => value + 1)} className="rounded-lg border px-3 py-1 disabled:opacity-40">Berikutnya</button></div></>} />
      ) : <div className="rounded-3xl border border-dashed border-gray-200 bg-white p-14 text-center"><p className="font-semibold text-gray-700">Belum ada data</p><p className="mt-1 text-sm text-gray-500">Ubah filter atau buat draft baru bila tersedia.</p></div>}

      <RewardsFormModal open={editing !== undefined} title={editing ? `Edit ${config.title}` : config.createLabel || `Buat ${config.title}`} resource={config.resource} fields={config.fields || []} initial={formInitial} busy={busy} onClose={() => setEditing(undefined)} onSubmit={save} />

      {selected ? <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-4" onClick={() => setSelected(null)}><div className={`max-h-[90vh] w-full overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl ${detailPreviewKind ? "max-w-6xl" : "max-w-3xl"}`} onClick={(event) => event.stopPropagation()}><div className="mb-5 flex items-start justify-between"><div><p className="text-xs font-semibold uppercase tracking-widest text-red-600">Detail</p><h2 className="text-xl font-bold text-gray-900">{String(selected.program_name || selected.promo_name || selected.voucher_name || selected.reward_name || selected.period_name || selected.name || `#${selected.id}`)}</h2></div><button onClick={() => setSelected(null)} className="rounded-lg p-2 text-gray-500 hover:bg-gray-100">×</button></div><div className={`grid gap-6 ${detailPreviewKind ? "lg:grid-cols-[minmax(0,1fr)_340px]" : ""}`}><div>{contextualAction ? <Link href={contextualAction.href} className="mb-5 inline-flex rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700">{contextualAction.label}</Link> : null}<DetailFields record={selected} /></div>{detailPreviewKind ? <MobilePreview kind={detailPreviewKind} value={selected} /> : null}</div></div></div> : null}
    </div>
  );
}


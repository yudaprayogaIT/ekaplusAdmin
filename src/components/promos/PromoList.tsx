"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { FaEdit, FaEye, FaSearch, FaTags, FaToggleOff, FaToggleOn, FaTrash } from "react-icons/fa";
import EntityPageHeader from "@/components/entity-management/EntityPageHeader";
import EntityTable from "@/components/entity-management/EntityTable";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import ErrorMessage from "@/components/ui/ErrorMessage";
import Pagination from "@/components/ui/Pagination";
import PerPageSelector from "@/components/ui/PerPageSelector";
import FilterBuilder from "@/components/filters/FilterBuilder";
import { PROMO_FILTER_FIELDS } from "@/config/filterFields";
import { useFilters } from "@/hooks/useFilters";
import { listPromos, PromoApiError, removePromo, togglePromo, type PromoFilters } from "@/services/promoService";
import { promoTypes, type PromoRecord, type PromoType } from "@/types/promo";
import { benefitLabel, formatPromoDate, isChecked, isPromoType, promoStatus } from "@/utils/promoModel";
import PromoLookupSelect from "./PromoLookupSelect";
import { useMasterLabels } from "./PromoScopes";
import { PromoImage } from "./PromoPreview";
import { promoButton, promoInput, promoPanel } from "./promoStyles";

const sortOptions = [
  { field: "sort_order", direction: "asc", label: "Urutan naik" },
  { field: "sort_order", direction: "desc", label: "Urutan turun" },
  { field: "promo_name", direction: "asc", label: "Nama A–Z" },
  { field: "promo_name", direction: "desc", label: "Nama Z–A" },
  { field: "start_date", direction: "asc", label: "Mulai terlama" },
  { field: "start_date", direction: "desc", label: "Mulai terbaru" },
] as const satisfies readonly { field: PromoFilters["sort"]; direction: PromoFilters["direction"]; label: string }[];

function BranchFilter({ token, value, onChange }: { token: string; value: string; onChange: (value: string | undefined) => void }) {
  const id = useId();
  const labels = useMasterLabels(token, "Branch", [value]);
  const selected = value ? labels[value] ?? { id: value, label: value } : null;
  return <div className="min-w-0 flex-1">
    <PromoLookupSelect id={id} token={token} kind="Branch" label="Pilih cabang" value={selected} keepParentOpen
      onSelect={(option) => onChange(option?.id)} />
  </div>;
}
type Prompt = { action: "toggle" | "delete"; record: PromoRecord };
type Results = Awaited<ReturnType<typeof listPromos>>;

const statusClass = {
  Berlangsung: "bg-emerald-50 text-emerald-800",
  Nonaktif: "bg-gray-100 text-gray-700",
  Terjadwal: "bg-blue-50 text-blue-800",
  Berakhir: "bg-amber-50 text-amber-800",
  "Tidak diketahui": "bg-gray-100 text-gray-700",
};

const rowAction = "inline-flex size-10 shrink-0 items-center justify-center rounded-xl border text-sm transition focus-visible:ring-2 focus-visible:ring-red-500 disabled:opacity-50";

function scope(scope: unknown) {
  return scope === "All" ? "Semua" : scope === "Selected" ? "Terpilih" : "—";
}

export function PromoLoading() {
  return <div role="status" aria-label="Memuat promo" className="space-y-3">
    <div className="h-20 animate-pulse rounded-2xl bg-gray-100" />
    <div className="h-52 animate-pulse rounded-2xl bg-gray-100" />
  </div>;
}

export function PromoError({ error, retry }: { error: Error; retry: () => void }) {
  const code = error instanceof PromoApiError ? error.status : undefined;
  return <ErrorMessage errorCode={code} title={code === 403 ? "GoBack menolak akses Promo" : undefined}
    message={error.message} onRetry={retry} showRetry={code !== 403 && code !== 404} />;
}

export default function PromoList({
  token, now, canCreate, canEdit, canDelete, onAdd, notify,
}: {
  token: string;
  now: number;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
  onAdd: () => void;
  notify: (message: string) => void;
}) {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [type, setType] = useState<PromoType | "">("");
  const [sortIndex, setSortIndex] = useState(0);
  const [page, setPage] = useState(1);
  const { filters, setFilters } = useFilters({ entity: "promo", onFiltersChange: () => setPage(1) });
  const [perPage, setPerPage] = useState(20);
  const [results, setResults] = useState<Results | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [loading, setLoading] = useState(true);
  const [revision, setRevision] = useState(0);
  const [prompt, setPrompt] = useState<Prompt | null>(null);
  const [mutating, setMutating] = useState(false);
  const [mutationError, setMutationError] = useState("");
  const mutationLock = useRef(false);
  const startDates = filters.filter(([field, operator]) => field === "end_date" && operator === ">=").map(([, , value]) => String(value));
  const endDates = filters.filter(([field, operator]) => field === "start_date" && operator === "<=").map(([, , value]) => String(value));
  const invalidPeriod = startDates.some((start) => endDates.some((end) => start > end));

  useEffect(() => {
    if (search === debouncedSearch) return;
    const timer = window.setTimeout(() => {
      setPage(1);
      setDebouncedSearch(search);
    }, 300);
    return () => window.clearTimeout(timer);
  }, [search, debouncedSearch]);

  useEffect(() => {
    if (invalidPeriod) return;
    const controller = new AbortController();
    setLoading(true);
    setError(null);
    const { field: sort, direction } = sortOptions[sortIndex];
    void listPromos(token, { search: debouncedSearch, type, advanced: filters, sort, direction }, page, perPage, controller.signal)
      .then((response) => {
        if (controller.signal.aborted) return;
        if (page > 1 && (!response.rows.length || (response.totalPages !== null && page > response.totalPages))) {
          setPage(Math.max(1, Math.min(page - 1, response.totalPages ?? page - 1)));
          return;
        }
        setResults(response);
      })
      .catch((cause: Error) => {
        if (!controller.signal.aborted) setError(cause);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [token, debouncedSearch, type, filters, sortIndex, page, perPage, revision, invalidPeriod]);

  async function confirmAction() {
    if (!prompt || mutationLock.current || (prompt.action === "delete" ? !canDelete : !canEdit)) return;
    mutationLock.current = true;
    setMutating(true);
    setMutationError("");
    setPrompt(null);
    try {
      if (prompt.action === "delete") {
        await removePromo(token, prompt.record.id);
        notify("Promo berhasil dihapus.");
      } else {
        const active = !isChecked(prompt.record.is_active);
        await togglePromo(token, prompt.record.id, active);
        notify(active ? "Promo diaktifkan." : "Promo dinonaktifkan.");
      }
      setRevision((value) => value + 1);
    } catch (cause) {
      setMutationError(cause instanceof Error ? cause.message : "Perubahan promo gagal.");
    } finally {
      mutationLock.current = false;
      setMutating(false);
    }
  }

  const filtered = Boolean(debouncedSearch || type || filters.length);
  const becomingActive = prompt && !isChecked(prompt.record.is_active);
  const target = prompt && ([prompt.record.promo_name, prompt.record.name].filter(Boolean).join(" · ") || String(prompt.record.id));
  return (
    <div className="space-y-4">
      <EntityPageHeader title="Promo" description="Kelola promo dan cakupan tampilnya di Ekaplus."
        icon={<FaTags aria-hidden />} addLabel={canCreate ? "Tambah Promo" : undefined} onAdd={canCreate ? onAdd : undefined}
        accentClasses={{ buttonBg: "bg-gradient-to-r from-red-500 to-red-600" }} />
      <div className={`${promoPanel} grid grid-cols-[minmax(0,1fr)_auto] items-end gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(10rem,15rem)_auto]`}>
        <label className="col-span-2 text-sm font-medium sm:col-span-1">
          Cari Promo
          <span className="relative mt-1 block">
            <FaSearch aria-hidden className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-gray-400" />
            <input type="search" className={`${promoInput} pl-9`} value={search} onChange={(event) => setSearch(event.target.value)}
              placeholder="Kode, nama, atau deskripsi promo" />
          </span>
        </label>
        <label className="text-sm font-medium">
          Jenis Promo
          <select className={`${promoInput} mt-1`} value={type} onChange={(event) => {
            setType(event.target.value as PromoType | "");
            setPage(1);
          }}>
            <option value="">Semua Jenis</option>
            {Object.entries(promoTypes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <FilterBuilder entity="promo" config={PROMO_FILTER_FIELDS} dropdownAlign="right" onApply={setFilters}
          renderValue={(field, value, changeValue) => field.field === "branches.branch.id"
            ? <BranchFilter token={token} value={typeof value === "string" || typeof value === "number" ? String(value) : ""} onChange={changeValue} />
            : undefined} />
        {invalidPeriod && <p role="alert" className="col-span-full text-sm text-red-700">Tanggal akhir filter minimal sama dengan tanggal awal.</p>}
      </div>
      {mutationError && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{mutationError}</p>}
      {mutating && <p role="status" className="text-sm">Memperbarui promo…</p>}

      {!invalidPeriod && (loading ? <PromoLoading /> : error ? <PromoError error={error} retry={() => setRevision((value) => value + 1)} /> :
        results?.rows.length ? <>
          <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-2">
            <label className="flex items-center gap-2 text-sm text-gray-600">
              Urutkan
              <select className="rounded-lg border border-gray-300 px-2 py-2 text-sm text-gray-700 focus:ring-2 focus:ring-red-500"
                value={sortIndex} onChange={(event) => { setSortIndex(Number(event.target.value)); setPage(1); }}>
                {sortOptions.map(({ label }, index) => <option key={label} value={index}>{label}</option>)}
              </select>
            </label>
            <PerPageSelector value={perPage} options={[10, 20, 50]} onChange={(value) => { setPerPage(value); setPage(1); }} />
          </div>
          <EntityTable getRowKey={(row) => row.id} rows={results.rows} columns={[
            { key: "promo", header: "Promo", className: "min-w-52", render: (row) => (
              <div className="flex items-center gap-3">
                <PromoImage value={row.promo_image} alt="Thumbnail promo" className="h-12 w-12 shrink-0 rounded-lg" />
                <div className="min-w-0">
                  <Link className="block break-words text-sm font-semibold text-gray-900 hover:text-red-700 focus-visible:ring-2 focus-visible:ring-red-500"
                    href={`/promos/?id=${encodeURIComponent(String(row.id))}`}>{String(row.promo_name || "Detail Promo")}</Link>
                  <span className="text-xs text-gray-500">{row.name || "—"}</span>
                </div>
              </div>
            ) },
            { key: "benefit", header: "Jenis & Benefit", className: "min-w-40", render: (row) => <div className="text-sm">
              <div>{isPromoType(row.promo_type) ? promoTypes[row.promo_type] : String(row.promo_type || "—")}</div>
              <div className="mt-1 text-xs text-gray-600">{benefitLabel(row)}</div>
            </div> },
            { key: "period", header: "Periode (WIB)", className: "min-w-36", render: (row) => <div className="text-xs">
              <div>{formatPromoDate(row.start_date)}</div><div>{formatPromoDate(row.end_date)}</div>
            </div> },
            { key: "scope", header: "Cakupan", className: "min-w-32", render: (row) => <ul className="space-y-0.5 text-xs">
              <li>Cabang · {scope(row.branch_scope)}</li>
              <li>Customer · {scope(row.customer_scope)}</li>
              <li>Produk · {scope(row.item_scope)}</li>
            </ul> },
            { key: "status", header: "Status", render: (row) => {
              const status = promoStatus(row, now);
              return <div className="flex flex-col items-start gap-1 whitespace-nowrap">
                <span className={`rounded-full px-2 py-1 text-xs font-semibold ${statusClass[status]}`}>{status}</span>
                {isChecked(row.is_featured) && <span className="px-2 text-xs font-medium text-amber-700">Unggulan</span>}
              </div>;
            } },
            { key: "action", header: "Aksi", render: (row) => {
              const href = `/promos/?id=${encodeURIComponent(String(row.id))}`;
              const active = isChecked(row.is_active);
              const toggleLabel = active ? "Nonaktifkan promo" : "Aktifkan promo";
              return <div className="flex items-center gap-1.5">
                <Link title="Lihat promo" aria-label="Lihat promo" href={href}
                  className={`${rowAction} border-gray-200 text-gray-600 hover:bg-gray-50`}><FaEye aria-hidden /></Link>
                {canEdit && <>
                  <Link title="Edit promo" aria-label="Edit promo" href={`${href}&edit=1`}
                    className={`${rowAction} border-blue-200 text-blue-700 hover:bg-blue-50`}><FaEdit aria-hidden /></Link>
                  <button type="button" title={toggleLabel} aria-label={toggleLabel}
                    className={`${rowAction} ${active ? "border-amber-200 text-amber-700 hover:bg-amber-50" : "border-emerald-200 text-emerald-700 hover:bg-emerald-50"}`}
                    disabled={mutating} onClick={() => setPrompt({ action: "toggle", record: row })}>
                    {active ? <FaToggleOn aria-hidden /> : <FaToggleOff aria-hidden />}
                  </button>
                </>}
                {canDelete && <button type="button" title="Hapus promo" aria-label="Hapus promo" disabled={mutating}
                  className={`${rowAction} border-rose-200 text-rose-700 hover:bg-rose-50`}
                  onClick={() => setPrompt({ action: "delete", record: row })}><FaTrash aria-hidden /></button>}
              </div>;
            } },
          ]} />
          {results.total !== null ? <Pagination currentPage={page} totalPages={results.totalPages || 1}
            itemsPerPage={results.pageSize} totalItems={results.total} onPageChange={setPage} /> :
            <div className="flex items-center justify-end gap-2">
              <button className={promoButton} disabled={page <= 1} onClick={() => setPage(page - 1)}>Sebelumnya</button>
              <span className="text-sm">Halaman {page}</span>
              <button className={promoButton} disabled={!results.hasNext} onClick={() => setPage(page + 1)}>Berikutnya</button>
            </div>}
        </> : <div role="status" className={`${promoPanel} py-12 text-center text-sm text-gray-600`}>
          {filtered ? "Tidak ada promo yang cocok dengan pencarian dan filter." : "Belum ada promo."}
        </div>)}
      {prompt && <ConfirmDialog open
        title={prompt.action === "delete" ? "Hapus Promo?" : becomingActive ? "Aktifkan Promo?" : "Nonaktifkan Promo?"}
        description={prompt.action === "delete" ? `Hapus ${target}? Tindakan ini tidak dapat dibatalkan.` :
          becomingActive ? `${target} akan dapat tampil sesuai periode dan cakupan promo.` :
            `${target} tidak akan tampil kepada customer setelah dinonaktifkan.`}
        confirmLabel={prompt.action === "delete" ? "Hapus" : becomingActive ? "Aktifkan" : "Nonaktifkan"}
        variant={prompt.action === "delete" ? "danger" : "warning"}
        onConfirm={() => void confirmAction()} onCancel={() => setPrompt(null)} />}
    </div>
  );
}

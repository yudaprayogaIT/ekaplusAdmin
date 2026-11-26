"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { FaArrowLeft, FaArrowRight, FaCheck, FaEye, FaXmark } from "react-icons/fa6";
import type { DemoRecord } from "@/types/rewardsBenefits";
import type { FieldConfig } from "./pageConfigs";
import { rewardsWizardDefinitions } from "./wizardDefinitions";
import MobilePreview from "./MobilePreview";
import { useUnsavedChanges } from "@/hooks/useUnsavedChanges";
import UnsavedChangesDialog from "@/components/ui/UnsavedChangesDialog";

type Props = {
  open: boolean;
  title: string;
  resource: string;
  fields: FieldConfig[];
  initial?: DemoRecord | null;
  busy?: boolean;
  onClose: () => void;
  onSubmit: (value: DemoRecord) => Promise<void>;
};

function isEmpty(value: unknown) { return value === "" || value === undefined || value === null; }

function fieldVisible(field: FieldConfig, value: DemoRecord) {
  if (["discount_percent", "max_discount_amount"].includes(field.key)) return value.promo_type === "PERCENT_DISCOUNT" || value.voucher_type === "PERCENT_DISCOUNT";
  if (field.key === "discount_amount") return value.promo_type === "FIXED_DISCOUNT";
  if (field.key === "special_price") return value.promo_type === "SPECIAL_PRICE";
  if (field.key === "face_value") return value.voucher_type === "FIXED_DISCOUNT";
  if (field.key === "valid_days") return value.validity_mode === "DAYS_FROM_ISSUE";
  return true;
}

export default function RewardsFormModal({ open, title, resource, fields, initial, busy, onClose, onSubmit }: Props) {
  const [value, setValue] = useState<DemoRecord>({});
  const [initialValue, setInitialValue] = useState<DemoRecord>({});
  const [error, setError] = useState("");
  const [step, setStep] = useState(0);
  const [showMobilePreview, setShowMobilePreview] = useState(false);
  const wizard = rewardsWizardDefinitions[resource];
  const isDirty = useMemo(() => JSON.stringify(value) !== JSON.stringify(initialValue), [initialValue, value]);
  const { showConfirm, handleClose, handleConfirmClose, handleCancelClose } = useUnsavedChanges({ isDirty, onClose });

  useEffect(() => {
    if (open) {
      const next: DemoRecord = {};
      for (const field of fields) {
        const current = initial?.[field.key];
        next[field.key] = current ?? (field.type === "checkbox" ? 0 : "");
      }
      setValue(next); setInitialValue(next); setError(""); setStep(0); setShowMobilePreview(false);
    }
  }, [open, initial, fields]);

  useEffect(() => {
    if (!open) return;
    const listener = (event: KeyboardEvent) => { if (event.key === "Escape") handleClose(); };
    window.addEventListener("keydown", listener);
    return () => window.removeEventListener("keydown", listener);
  }, [open, handleClose]);

  if (!open) return null;

  const validate = (targetFields: FieldConfig[]) => {
    for (const field of targetFields.filter((item) => fieldVisible(item, value))) {
      if (field.required && isEmpty(value[field.key])) return `${field.label} wajib diisi.`;
      if (field.type === "number" && !isEmpty(value[field.key]) && Number(value[field.key]) < 0) return `${field.label} tidak boleh negatif.`;
    }
    if (value.start_date && value.end_date && String(value.start_date) > String(value.end_date)) return "Tanggal selesai harus setelah tanggal mulai.";
    if (value.discount_percent && Number(value.discount_percent) > 100) return "Diskon persen maksimal 100%.";
    return "";
  };

  const allVisibleFields = fields.filter((field) => fieldVisible(field, value));
  const currentFieldKeys = wizard?.steps[step]?.fields || fields.map((field) => field.key);
  const currentFields = allVisibleFields.filter((field) => currentFieldKeys.includes(field.key));
  const isReview = Boolean(wizard && step === wizard.steps.length - 1);
  const next = () => { const message = validate(currentFields); if (message) { setError(message); return; } setError(""); setStep((current) => Math.min(current + 1, (wizard?.steps.length || 1) - 1)); };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const message = validate(allVisibleFields); if (message) { setError(message); return; }
    setError("");
    try { await onSubmit(value); setInitialValue(value); } catch (cause) { setError(cause instanceof Error ? cause.message : "Data gagal disimpan."); }
  };

  const input = (field: FieldConfig) => {
    const common = `w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-red-400 focus:ring-2 focus:ring-red-100 ${field.readOnly ? "bg-gray-100 text-gray-500" : ""}`;
    return <label key={field.key} className={field.type === "textarea" ? "sm:col-span-2" : ""}><span className="mb-1.5 block text-sm font-medium text-gray-700">{field.label}{field.required ? " *" : ""}</span>
      {field.type === "select" ? <select className={common} value={String(value[field.key] ?? "")} disabled={field.readOnly} onChange={(event) => setValue((current) => ({ ...current, [field.key]: event.target.value }))}><option value="">Pilih...</option>{field.options?.map((option) => <option key={option} value={option}>{option.replaceAll("_", " ")}</option>)}</select>
      : field.type === "textarea" ? <textarea className={common} rows={3} value={String(value[field.key] ?? "")} disabled={field.readOnly} onChange={(event) => setValue((current) => ({ ...current, [field.key]: event.target.value }))} />
      : field.type === "checkbox" ? <span className="flex items-center gap-2 rounded-xl border border-gray-200 px-3 py-2.5 text-sm text-gray-600"><input type="checkbox" className="h-5 w-5 accent-red-600" checked={Boolean(value[field.key])} disabled={field.readOnly} onChange={(event) => setValue((current) => ({ ...current, [field.key]: event.target.checked ? 1 : 0 }))} /> Ya</span>
      : <input className={common} type={field.type || "text"} value={String(value[field.key] ?? "")} disabled={field.readOnly} onChange={(event) => setValue((current) => ({ ...current, [field.key]: field.type === "number" && event.target.value !== "" ? Number(event.target.value) : event.target.value }))} />}
    </label>;
  };

  return <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 p-2 md:p-4" role="dialog" aria-modal="true" aria-label={title}>
    <form onSubmit={submit} className={`max-h-[94vh] w-full overflow-y-auto rounded-3xl bg-white shadow-2xl ${wizard ? "max-w-6xl" : "max-w-2xl"}`}>
      <div className="sticky top-0 z-20 flex items-center justify-between border-b border-gray-100 bg-white px-5 py-4"><div><h2 className="text-lg font-bold text-gray-900">{title}</h2>{wizard ? <p className="mt-0.5 text-xs text-gray-500">Draft tersimpan ke dataset demo setelah tombol Simpan Draft ditekan.</p> : null}</div><button type="button" onClick={handleClose} className="rounded-lg p-2 text-gray-500 hover:bg-gray-100" aria-label="Tutup"><FaXmark /></button></div>
      {wizard ? <div className="border-b border-gray-100 px-5 py-4"><div className="flex min-w-max gap-2 overflow-x-auto pb-1">{wizard.steps.map((item, index) => <button key={item.title} type="button" onClick={() => index < step ? setStep(index) : undefined} className={`flex items-center gap-2 rounded-xl px-3 py-2 text-left text-xs ${index === step ? "bg-red-600 text-white" : index < step ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-400"}`}><span className="flex h-5 w-5 items-center justify-center rounded-full bg-white/20 font-bold">{index < step ? <FaCheck /> : index + 1}</span><span className="font-semibold">{item.title}</span></button>)}</div></div> : null}
      <div className={`grid gap-6 p-5 ${wizard ? "lg:grid-cols-[minmax(0,1fr)_340px]" : ""}`}><div>
        {wizard ? <div className="mb-5"><p className="text-xs font-semibold uppercase tracking-wider text-red-600">Langkah {step + 1} dari {wizard.steps.length}</p><h3 className="mt-1 text-xl font-bold text-gray-900">{wizard.steps[step].title}</h3><p className="mt-1 text-sm text-gray-500">{wizard.steps[step].description}</p></div> : null}
        {isReview ? <div className="space-y-4"><div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"><strong>Review draft.</strong> Menyimpan draft tidak mempublikasikan atau mengaktifkan data. Aktivasi dilakukan terpisah setelah semua dependency valid.</div><dl className="grid gap-3 sm:grid-cols-2">{allVisibleFields.filter((field) => !isEmpty(value[field.key]) && field.key !== "status").map((field) => <div key={field.key} className="rounded-xl bg-gray-50 p-3"><dt className="text-xs font-semibold uppercase tracking-wide text-gray-400">{field.label}</dt><dd className="mt-1 break-words text-sm text-gray-800">{field.type === "checkbox" ? (value[field.key] ? "Ya" : "Tidak") : String(value[field.key])}</dd></div>)}</dl></div> : <div className="grid gap-4 sm:grid-cols-2">{currentFields.map(input)}</div>}
        {error ? <p className="mt-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700" role="alert">{error}</p> : null}
        {wizard ? <button type="button" onClick={() => setShowMobilePreview((current) => !current)} className="mt-5 inline-flex items-center gap-2 rounded-xl border border-gray-200 px-3 py-2 text-sm font-semibold text-gray-600 lg:hidden"><FaEye /> {showMobilePreview ? "Tutup Preview" : "Preview Mobile"}</button> : null}
      </div>{wizard ? <div className={`${showMobilePreview ? "block" : "hidden"} lg:block`}><MobilePreview kind={wizard.preview} value={value} /></div> : null}</div>
      <div className="sticky bottom-0 z-20 flex flex-wrap justify-between gap-2 border-t border-gray-100 bg-white px-5 py-4"><button type="button" onClick={handleClose} className="rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-600">Batal</button><div className="flex gap-2">{wizard && step > 0 ? <button type="button" onClick={() => { setError(""); setStep((current) => current - 1); }} className="inline-flex items-center gap-2 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700"><FaArrowLeft /> Kembali</button> : null}{wizard && !isReview ? <button type="button" onClick={next} className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700">Lanjut <FaArrowRight /></button> : <button disabled={busy} className="rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50">{busy ? "Menyimpan..." : "Simpan Draft"}</button>}</div></div>
    </form><UnsavedChangesDialog open={showConfirm} onConfirm={handleConfirmClose} onCancel={handleCancelClose} />
  </div>;
}

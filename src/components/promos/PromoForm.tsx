"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { FaEye } from "react-icons/fa";
import { FaCircleQuestion } from "react-icons/fa6";
import BannerImageEditor from "@/components/banners/BannerImageEditor";
import BannerImagePicker from "@/components/banners/BannerImagePicker";
import {
  benefitNumbers, conditionNumbers, promoMediaFields, promoTypes,
  type LookupOption, type NumberField, type PromoDraft, type PromoErrors, type PromoFiles, type PromoMediaField, type PromoRecord,
} from "@/types/promo";
import { PromoApiError, savePromoWithMedia } from "@/services/promoService";
import { useUnsavedChanges } from "@/hooks/useUnsavedChanges";
import UnsavedChangesDialog from "@/components/ui/UnsavedChangesDialog";
import PromoHelp from "./PromoHelp";
import PromoLookupSelect from "./PromoLookupSelect";
import PromoPreview, { PromoImage, promoImageCrops } from "./PromoPreview";
import PromoScopes, { useMasterLabels, type ChangeDraft } from "./PromoScopes";
import { benefitFields, changePromoType, isPromoType, rupiah, toDraft, toPayload, validatePromo } from "@/utils/promoModel";
import { promoAction, promoButton, promoInput, promoPanel, promoPrimary } from "./promoStyles";

const currencyFields: NumberField[] = ["max_discount_amount", "discount_amount", "special_price", "minimum_purchase_amount"];
const integerFields: NumberField[] = ["sort_order", "usage_limit", "usage_limit_per_customer"];
const maxPromoSourceSizeMb = 20;

export default function PromoForm({
  token, original, onClose, onSaved,
}: { token: string; original?: PromoRecord; onClose: () => void; onSaved: (message: string) => void }) {
  const [initial] = useState(() => toDraft(original));
  const [draft, setDraft] = useState(initial);
  const [errors, setErrors] = useState<PromoErrors>({});
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [preview, setPreview] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [pickedItem, setPickedItem] = useState<LookupOption | null>(null);
  const [mediaChanges, setMediaChanges] = useState<Partial<Record<PromoMediaField, File | null>>>({});
  const [mediaErrors, setMediaErrors] = useState<Partial<Record<PromoMediaField, string>>>({});
  const [previewUrls, setPreviewUrls] = useState<Partial<Record<PromoMediaField, string>>>({});
  const [pendingMedia, setPendingMedia] = useState<{ field: PromoMediaField; file: File } | null>(null);
  const sourceFiles = useRef<PromoFiles>({});
  const uploadedFiles = useRef<PromoFiles>({});
  const savingRef = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const itemLabels = useMasterLabels(token, "Item", [initial.bonus_item]);
  const item = pickedItem?.id === draft.bonus_item ? pickedItem : (
    draft.bonus_item ? itemLabels[draft.bonus_item] ?? { id: draft.bonus_item, label: draft.bonus_item } : null
  );
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial) || Object.keys(mediaChanges).length > 0;
  const { showConfirm, handleClose, handleConfirmClose, handleCancelClose } = useUnsavedChanges({ isDirty: dirty, onClose });

  useEffect(() => {
    if (!dirty || saving) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty, saving]);

  useEffect(() => {
    const urls: typeof previewUrls = {};
    for (const field of promoMediaFields) {
      const file = mediaChanges[field];
      if (file) urls[field] = URL.createObjectURL(file);
    }
    setPreviewUrls(urls);
    return () => Object.values(urls).forEach((url) => URL.revokeObjectURL(url));
  }, [mediaChanges]);

  const change: ChangeDraft = (field, value) => {
    setDraft((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  function focusField(field: string) {
    requestAnimationFrame(() =>
      formRef.current?.querySelector<HTMLElement>(`[id="${field}-picker"], [id="${field}"]`)?.focus(),
    );
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingRef.current || pendingMedia) return;
    setMessage("");
    const invalid = { ...validatePromo(draft), ...mediaErrors };
    setErrors(invalid);
    const firstError = Object.keys(invalid)[0];
    if (firstError) {
      focusField(firstError);
      return;
    }
    savingRef.current = true;
    setSaving(true);
    try {
      const payload = toPayload(draft, original);
      const pendingFiles: PromoFiles = {};
      for (const field of promoMediaFields) {
        const change = mediaChanges[field];
        if (change === null) payload[field] = "";
        if (change && change !== uploadedFiles.current[field]) pendingFiles[field] = change;
      }
      await savePromoWithMedia(token, payload, original?.id, pendingFiles, () => {
        Object.assign(uploadedFiles.current, pendingFiles);
      });
      onSaved(original ? "Perubahan promo disimpan." : "Promo berhasil dibuat.");
    } catch (cause) {
      const error = cause instanceof Error ? cause.message : "Promo gagal disimpan.";
      if (Object.keys(uploadedFiles.current).length) setMessage(`Lampiran sudah tersimpan. Perubahan promo lainnya gagal: ${error}`);
      if (cause instanceof PromoApiError && cause.promoNameTaken) {
        setErrors({ promo_name: cause.message });
        focusField("promo_name");
      } else if (!Object.keys(uploadedFiles.current).length) {
        setMessage(error);
      }
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  function fieldFeedback(field: keyof PromoDraft) {
    return {
      id: field,
      "aria-invalid": Boolean(errors[field]),
      "aria-describedby": errors[field] ? `${field}-error` : undefined,
    };
  }

  function errorText(field: keyof PromoDraft) {
    return errors[field] && <span id={`${field}-error`} className="mt-1 block text-xs font-medium text-red-700">{errors[field]}</span>;
  }

  function textField(field: "promo_name" | "description" | "terms_and_conditions" | "start_date" | "end_date", label: string) {
    const long = field === "description" || field === "terms_and_conditions";
    const date = field === "start_date" || field === "end_date";
    const props = { ...fieldFeedback(field), value: draft[field], className: `${promoInput} mt-1`, required: true };
    return (
      <label className="block min-w-0 text-sm font-medium">
        {label}
        {long ? <textarea {...props} rows={3} onChange={(event) => change(field, event.target.value)} /> : (
          <input {...props} type={date ? "datetime-local" : "text"} step={date ? 1 : undefined} onChange={(event) => change(field, event.target.value)} />
        )}
        {errorText(field)}
      </label>
    );
  }

  function numberField(field: NumberField, label: string, required = false) {
    return (
      <label key={field} className="block min-w-0 text-sm font-medium">
        {label}
        <input
          {...fieldFeedback(field)}
          className={`${promoInput} mt-1`}
          type="number"
          required={required}
          step={integerFields.includes(field) ? "1" : "any"}
          min={field === "sort_order" ? undefined : 0}
          max={field === "discount_percentage" ? 100 : undefined}
          value={draft[field]}
          onChange={(event) => change(field, event.target.value)}
        />
        {currencyFields.includes(field) && draft[field] && Number.isFinite(Number(draft[field])) &&
          <span className="mt-1 block text-xs text-gray-600">{rupiah.format(Number(draft[field]))}</span>}
        {errorText(field)}
      </label>
    );
  }

  function check(field: "is_active" | "is_featured" | "is_combinable", label: string) {
    return <label className="inline-flex min-h-10 items-center gap-2 text-sm font-medium">
      <input type="checkbox" checked={draft[field]} onChange={(event) => change(field, event.target.checked)}
        className="h-4 w-4 accent-red-600 focus-visible:ring-2 focus-visible:ring-red-500" />{label}
    </label>;
  }

  function setMediaError(field: PromoMediaField, error?: string) {
    setMediaErrors((current) => {
      const next = { ...current };
      if (error) next[field] = error;
      else delete next[field];
      return next;
    });
    setErrors((current) => ({ ...current, [field]: undefined }));
  }

  function selectMedia(field: PromoMediaField, file: File) {
    setMediaError(field);
    setPendingMedia({ field, file });
  }

  function updateMedia(field: PromoMediaField, file: File | null) {
    setMediaError(field);
    if (!file) delete sourceFiles.current[field];
    setMediaChanges((current) => {
      const next = { ...current };
      if (file || draft[field] || uploadedFiles.current[field]) next[field] = file;
      else delete next[field];
      return next;
    });
  }

  function media(field: PromoMediaField, label: string) {
    const crop = promoImageCrops[field];
    const file = mediaChanges[field];
    const current = file === null ? "" : draft[field];
    const hasImage = Boolean(file || current);
    const error = mediaErrors[field];
    return (
      <div className="min-w-0 space-y-2">
        <p className="text-sm font-medium">{label}</p>
        <BannerImagePicker
          id={field}
          label={`${hasImage ? "Ganti" : "Pilih"} ${label}`}
          width={crop.width}
          height={crop.height}
          disabled={saving || Boolean(pendingMedia)}
          errorId={error ? `${field}-error` : undefined}
          maxSourceSizeMb={maxPromoSourceSizeMb}
          onSelect={(file) => selectMedia(field, file)}
          onError={(error) => setMediaError(field, error)}
        />
        {file && <p className="break-all text-xs text-gray-600" role="status">
          {uploadedFiles.current[field] === file ? "Gambar tersimpan" : "Gambar baru siap disimpan"} · {file.name}
        </p>}
        {error && <p id={`${field}-error`} role="alert" className="text-xs font-medium text-red-700">{error}</p>}
        {hasImage && <PromoImage value={current} localUrl={previewUrls[field]} alt={label} crop={crop}
          className={`w-full rounded-xl ${field === "banner" ? "max-w-lg" : "max-w-56"}`} />}
        {file && <button type="button" className={promoAction}
          onClick={() => setPendingMedia({ field, file: sourceFiles.current[field] || file })}>Atur ulang {label.toLowerCase()}</button>}
        {(hasImage || error) && <button type="button" className={promoAction} onClick={() => updateMedia(field, null)}>
          {hasImage ? `Hapus ${label.toLowerCase()}` : "Batal pilih gambar"}
        </button>}
      </div>
    );
  }

  const fields = draft.promo_type ? benefitFields[draft.promo_type] : [];
  return (
    <>
      <form ref={formRef} noValidate onSubmit={(event) => void submit(event)} aria-busy={saving}>
        <fieldset disabled={saving || Boolean(pendingMedia)} className="min-w-0 space-y-4">
          <section className={`${promoPanel} space-y-4`}>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="text-xl font-bold">{original ? "Edit Promo" : "Tambah Promo"}</h1>
                {original?.name && <p className="mt-1 text-sm text-gray-600">Kode promo {original.name}</p>}
              </div>
              <div className="flex flex-wrap gap-2">
                {!original && <button type="button" className={promoButton} aria-haspopup="dialog" onClick={() => setPreview(true)}>
                  <FaEye aria-hidden /> Lihat Pratinjau
                </button>}
                <button type="button" className={promoButton} aria-haspopup="dialog" onClick={() => setShowHelp(true)}>
                  <FaCircleQuestion aria-hidden /> Bantuan Pengisian
                </button>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {textField("promo_name", "Nama Promo")}
              <label className="text-sm font-medium">
                Jenis Promo
                <select {...fieldFeedback("promo_type")} required className={`${promoInput} mt-1`} value={draft.promo_type} onChange={(event) => {
                  const type = event.target.value;
                  setDraft((current) => changePromoType(current, isPromoType(type) ? type : ""));
                  setErrors((current) => ({ ...current, promo_type: undefined, bonus_item: undefined }));
                }}>
                  <option value="">Pilih jenis promo</option>
                  {Object.entries(promoTypes).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
                {errorText("promo_type")}
              </label>
              {textField("description", "Deskripsi")}
              {textField("terms_and_conditions", "Syarat & Ketentuan")}
              {textField("start_date", "Mulai (WIB)")}
              {textField("end_date", "Berakhir (WIB)")}
              {numberField("sort_order", "Urutan")}
              <div className="flex flex-wrap items-end gap-x-4">
                {check("is_active", "Aktif")}
                {check("is_featured", "Promo Unggulan")}
              </div>
            </div>
          </section>

          {fields.length > 0 && <section className={`${promoPanel} space-y-4`}>
            <h2 className="font-semibold">Benefit Promo</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {draft.promo_type === "Bonus Item" && <PromoLookupSelect id="bonus_item" token={token} kind="Item" label="Item Bonus"
                value={item} error={errors.bonus_item} onSelect={(option) => {
                  setPickedItem(option);
                  change("bonus_item", option?.id || "");
                }} />}
              {fields.map((field) => numberField(field, benefitNumbers[field], true))}
            </div>
          </section>}

          <section className={`${promoPanel} space-y-4`}>
            <h2 className="font-semibold">Ketentuan Promo</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              {Object.entries(conditionNumbers).map(([field, label]) => numberField(field as NumberField, label))}
            </div>
            {check("is_combinable", "Dapat Digabung dengan Promo Lain")}
          </section>

          <PromoScopes token={token} draft={draft} errors={errors} change={change} />

          <section className={`${promoPanel} space-y-4`}>
            <h2 className="font-semibold">Media Promo</h2>
            <p className="text-sm text-gray-600">Hasil crop maksimal 5 MB per gambar. Tekan Simpan Promo untuk menyimpan penggantian gambar.</p>
            <div className="grid gap-4 sm:grid-cols-2">
              {media("banner", "Banner")}
              {media("promo_image", "Gambar Promo")}
            </div>
          </section>
          {Object.values(errors).some(Boolean) && <p role="alert" className="text-sm font-medium text-red-700">Periksa kembali isian yang ditandai.</p>}
          {message && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-800">{message}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" className={promoButton} onClick={handleClose}>Batal</button>
            <button type="button" className={promoButton} aria-haspopup="dialog" onClick={() => setPreview(true)}><FaEye aria-hidden /> Lihat Pratinjau</button>
            <button type="submit" className={promoPrimary}>{saving ? "Menyimpan…" : "Simpan Promo"}</button>
          </div>
        </fieldset>
      </form>
      {showHelp && <PromoHelp onClose={() => setShowHelp(false)} />}
      {preview && <PromoPreview
        promo={{
          ...draft,
          banner: mediaChanges.banner === null ? "" : draft.banner,
          promo_image: mediaChanges.promo_image === null ? "" : draft.promo_image,
        }}
        code={original?.name} itemScope={original ? original.item_scope : "All"}
        localUrls={previewUrls} itemLabel={item?.label} onClose={() => setPreview(false)}
      />}
      {pendingMedia && <BannerImageEditor file={pendingMedia.file} crop={promoImageCrops[pendingMedia.field]}
        onCancel={() => setPendingMedia(null)}
        onConfirm={(file) => {
          sourceFiles.current[pendingMedia.field] = pendingMedia.file;
          updateMedia(pendingMedia.field, file);
          setPendingMedia(null);
        }} />}
      <UnsavedChangesDialog open={showConfirm} onConfirm={handleConfirmClose} onCancel={handleCancelClose} />
    </>
  );
}

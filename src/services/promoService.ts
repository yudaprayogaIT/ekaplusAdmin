import { API_CONFIG, apiFetch, getQueryUrl, getResourceUrl } from "@/config/api";
import { asObject, asText, isRecordId, linkId, parsePromoDate } from "@/utils/promoModel";
import type { FilterTriple } from "@/types/filter";
import { promoMediaFields, type CustomerLevel, type LookupOption, type PromoFiles, type PromoRecord, type PromoType, type RecordId } from "@/types/promo";

const endpoints = API_CONFIG.ENDPOINTS;

export class PromoApiError extends Error {
  constructor(
    message: string,
    readonly status?: number,
    readonly promoNameTaken = false,
  ) {
    super(message);
    this.name = "PromoApiError";
  }
}

async function request(token: string, url: string, options?: RequestInit) {
  const response = await apiFetch(url, { cache: "no-store", ...options }, token).catch((error: unknown) => {
    if (options?.signal?.aborted) throw error;
    throw new PromoApiError("Gagal terhubung ke server. Periksa koneksi dan coba lagi.");
  });
  const payload = response.status === 204 ? {} : await response.json().catch(() => null);
  const body = asObject(payload);
  const data = asObject(body.data);
  const status = asText(body.status).toLowerCase();
  const errors = body.errors ?? data.errors;
  const hasErrors = Object.keys(asObject(errors)).length > 0 || (Array.isArray(errors) && errors.length > 0);
  if (!response.ok || ["failed", "error", "fail"].includes(status) || body.success === false ||
      body.error_code || data.error_code || body.error || hasErrors) {
    const fallback = response.status === 404 ? "Promo tidak ditemukan."
      : response.status === 403 ? "Anda tidak memiliki izin untuk melakukan aksi ini."
      : response.status === 401 ? "Sesi tidak valid atau telah berakhir."
      : `Permintaan gagal (${response.status}).`;
    const field = asObject(errors).promo_name;
    const fieldMessage = asText(Array.isArray(field) ? field[0] : field);
    const message = fieldMessage || asText(data.error_message ?? body.error_message ?? data.message ?? body.message ?? body.error) || fallback;
    const detail = [message, asText(body.code), asText(body.error_code), asText(data.error_code)].join(" ");
    const duplicate = options?.method !== "DELETE" && /duplicate|unique|already exists|sudah (ada|digunakan)|duplikat/i.test(detail);
    throw new PromoApiError(message, response.status, duplicate && (Boolean(field) || /promo.?name|nama promo/i.test(detail)));
  }
  if (payload === null) throw new PromoApiError("Format respons server tidak dapat dibaca.", response.status);
  return body;
}

export type PromoFilters = {
  search: string;
  type: PromoType | "";
  advanced: FilterTriple[];
  sort: "sort_order" | "promo_name" | "start_date";
  direction: "asc" | "desc";
};

function queryPage<T>(body: Record<string, unknown>, page: number, limit: number) {
  const data = asObject(body.data);
  const rows = Array.isArray(body.data) ? body.data : data.rows ?? data.data;
  if (!Array.isArray(rows)) throw new PromoApiError("Format daftar dari server tidak dapat dibaca.");
  const meta = asObject(body.meta ?? data.meta);
  const count = meta.total ?? meta.total_items ?? body.total;
  const reportedLimit = Number(meta.per_page ?? meta.page_size ?? limit);
  const pageSize = Number.isSafeInteger(reportedLimit) && reportedLimit > 0 ? reportedLimit : limit;
  const total = count != null && Number.isSafeInteger(Number(count)) && Number(count) >= 0
    ? Number(count)
    : null;
  const reportedPages = Number(meta.total_pages);
  const totalPages = total === null ? (reportedPages > 0 ? reportedPages : null) : Math.ceil(total / pageSize);
  return {
    rows: rows as T[],
    total,
    pageSize,
    totalPages,
    hasNext: totalPages === null ? rows.length === pageSize : page < totalPages,
  };
}

export async function listPromos(token: string, filters: PromoFilters, page: number, limit: number, signal: AbortSignal) {
  const triples: FilterTriple[] = [];
  if (filters.type) triples.push(["promo_type", "=", filters.type]);

  for (const [field, operator, value] of filters.advanced) {
    if (typeof value !== "number" && typeof value !== "string") continue;
    if ((field === "is_active" || field === "is_featured") && operator === "=" && /^[01]$/.test(String(value))) {
      triples.push([field, "=", Number(value)]);
    } else if (field === "branches.branch.id" && operator === "=" && isRecordId(value)) {
      triples.push([field, "=", String(value)]);
    } else if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) && parsePromoDate(`${value} 00:00:00`)) {
      if (field === "end_date" && operator === ">=") triples.push([field, ">=", `${value} 00:00:00`]);
      if (field === "start_date" && operator === "<=") triples.push([field, "<", nextCalendarDay(value)]);
    }
  }
  const hasBranchFilter = triples.some(([field]) => field === "branches.branch.id");
  if (hasBranchFilter) triples.push(["branch_scope", "=", "Selected"]);
  const body = await request(token, getQueryUrl(endpoints.PROMO, {
    fields: ["id", "name", "promo_name", "promo_type", "start_date", "end_date", "is_active", "is_featured",
      "branch_scope", "customer_scope", "item_scope", "promo_image", "discount_percentage", "max_discount_amount",
      "discount_amount", "special_price", "bonus_item", "bonus_qty", "sort_order"],
    page,
    limit,
    with_total: true,
    search: filters.search.trim() || undefined,
    filters: triples.length ? triples : undefined,
    childs: hasBranchFilter ? [{ alias: "branches", table: "promo_branch", fields: ["branch", "branch.id"] }] : undefined,
    order_by: [[filters.sort, filters.direction], ["id", "asc"]],
  }), { signal });
  const result = queryPage<PromoRecord>(body, page, limit);
  if (result.rows.some((row) => !isRecordId(row?.id))) throw new PromoApiError("Server mengembalikan promo tanpa ID yang valid.");
  return result;
}

function nextCalendarDay(day: string) {
  const date = new Date(`${day}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return `${date.toISOString().slice(0, 10)} 00:00:00`;
}

function promoUrl(id?: RecordId) {
  return getResourceUrl(endpoints.PROMO, id === undefined ? undefined : encodeURIComponent(String(id)));
}

export async function getPromo(token: string, id: RecordId, signal: AbortSignal): Promise<PromoRecord> {
  const body = await request(token, promoUrl(id), { signal });
  const record = asObject(body.data ?? body);
  if (!isRecordId(record.id) || String(record.id) !== String(id)) {
    throw new PromoApiError("Respons detail tidak memuat ID promo yang diminta.");
  }

  const missingChildren = [
    { alias: "branches", table: "promo_branch", scope: "branch_scope" },
    { alias: "customers", table: "promo_customer", scope: "customer_scope" },
  ].filter(({ alias, scope }) => record[scope] === "Selected" && !Array.isArray(record[alias]));
  if (missingChildren.length) {
    const extra = await request(token, getQueryUrl(endpoints.PROMO, {
      fields: ["id"],
      filters: [["id", "=", record.id]],
      limit: 1,
      childs: missingChildren.map(({ alias, table }) => ({ alias, table, fields: ["*"] })),
    }), { signal });
    const row = queryPage<Record<string, unknown>>(extra, 1, 1).rows[0];
    for (const { alias } of missingChildren) {
      if (String(row?.id) === String(record.id) && Array.isArray(row?.[alias])) record[alias] = row[alias];
    }
  }
  return { ...record, id: record.id };
}

export function savePromo(token: string, payload: Record<string, unknown>, id?: RecordId) {
  return request(token, promoUrl(id), {
    method: id === undefined ? "POST" : "PUT",
    body: JSON.stringify(payload),
  });
}

function promoFormData(payload: Record<string, unknown>, files: PromoFiles) {
  const formData = new FormData();
  for (const [field, value] of Object.entries(payload)) {
    if (Array.isArray(value)) {
      value.forEach((row: unknown, index) => {
        for (const [key, entry] of Object.entries(asObject(row))) {
          if (typeof entry === "string" || typeof entry === "number") {
            formData.append(`${field}[${index}][${key}]`, String(entry));
          }
        }
      });
    } else if (typeof value === "string" || typeof value === "number") {
      formData.append(field, String(value));
    }
  }
  for (const field of promoMediaFields) {
    const file = files[field];
    if (file) formData.set(field, file, file.name);
  }
  return formData;
}

export async function savePromoWithMedia(
  token: string,
  payload: Record<string, unknown>,
  id: RecordId | undefined,
  files: PromoFiles,
  onMediaSaved: () => void,
) {
  if (!promoMediaFields.some((field) => files[field])) return savePromo(token, payload, id);

  const clearsChildRows = ["branches", "customers"].some((field) => {
    const children = payload[field];
    return Array.isArray(children) && children.length === 0;
  });
  if (id !== undefined && clearsChildRows) {
    // The resource multipart convention uses indexed child keys. JSON can express a child list being cleared.
    await request(token, promoUrl(id), { method: "PUT", body: promoFormData({}, files) });
    onMediaSaved();
    return savePromo(token, payload, id);
  }

  return request(token, promoUrl(id), {
    method: id === undefined ? "POST" : "PUT",
    body: promoFormData(payload, files),
  });
}

export function togglePromo(token: string, id: RecordId, active: boolean) {
  return savePromo(token, { is_active: Number(active) }, id);
}

export function removePromo(token: string, id: RecordId) {
  return request(token, promoUrl(id), { method: "DELETE" });
}

const lookupConfig = {
  Branch: { endpoint: endpoints.BRANCH, label: "branch_name", fields: ["id", "name", "branch_name"] },
  Item: { endpoint: endpoints.ITEM, label: "item_name", fields: ["id", "item_code", "item_name"] },
  NBID: { endpoint: endpoints.NATIONAL_BRAND, label: "nb_name", fields: ["id", "name", "nb_name"] },
  GPID: { endpoint: endpoints.GROUP_PARENT, label: "gp_name", fields: ["id", "name", "gp_name"] },
  GCID: { endpoint: endpoints.GROUP_CUSTOMER, label: "gc_name", fields: ["id", "name", "gc_name"] },
  BCID: {
    endpoint: endpoints.BRANCH_CUSTOMER_V2,
    label: "name",
    fields: ["id", "name", "gcid", "gcid.gc_name", "branch", "branch.id", "branch.branch_name", "branch.city"],
  },
};

export type PromoLookup = CustomerLevel | "Branch" | "Item";

function lookupOption(row: Record<string, unknown>, kind: PromoLookup): LookupOption {
  const branch = asObject(row.branch);
  const relations = asObject(row._relations);
  const branchRelation = asObject(relations.branch);
  const gc = asObject(row.gcid);
  const gcRelation = asObject(relations.gcid);
  const code = asText(kind === "Item" ? row.item_code : row.name);
  return {
    id: asText(row.id),
    label: asText(kind === "BCID"
      ? gc.gc_name ?? gcRelation.gc_name ?? row["gcid.gc_name"] ?? row.name
      : row[lookupConfig[kind].label]) || code || asText(row.id),
    code,
    branch: kind === "BCID" ? linkId(branchRelation.id ?? row["branch.id"] ?? row.branch) : undefined,
    branchLabel: asText(branch.branch_name ?? branchRelation.branch_name ?? row["branch.branch_name"] ?? branch.city ??
      branchRelation.city ?? row["branch.city"]),
  };
}

export async function lookupPromoMaster(
  token: string,
  kind: PromoLookup,
  search: string,
  page: number,
  signal: AbortSignal,
  ids?: string[],
) {
  const { fields, endpoint } = lookupConfig[kind];
  const limit = ids?.length ?? 20;
  const body = await request(token, getQueryUrl(endpoint, {
    fields,
    ...(ids?.length ? { filters: [["id", "in", ids]] } : { search: search.trim() || undefined }),
    order_by: [["id", "asc"]],
    page,
    limit,
    with_total: true,
  }), { signal });
  const result = queryPage<Record<string, unknown>>(body, page, limit);
  return { options: result.rows.filter((row) => isRecordId(row?.id)).map((row) => lookupOption(row, kind)), hasNext: result.hasNext };
}

import {
  API_CONFIG,
  apiFetch,
  getQueryUrl,
  getResourceUrl,
} from "@/config/api";
import { handleApiError } from "@/utils/apiError";
import type {
  CustomerServiceList,
  Feedback,
  FeedbackCategory,
  FeedbackMessage,
  FeedbackStatus,
  FeedbackType,
} from "@/types/customerService";

type JsonRecord = Record<string, unknown>;
const record = (value: unknown): JsonRecord =>
  value && typeof value === "object" && !Array.isArray(value)
    ? (value as JsonRecord)
    : {};
const numberValue = (value: unknown, fallback = 0) =>
  Number.isFinite(Number(value)) ? Number(value) : fallback;

async function json(response: Response): Promise<JsonRecord> {
  let body: JsonRecord = {};
  try {
    body = record(await response.json());
  } catch {}
  if (!response.ok || body.error_code) {
    const error = await handleApiError(
      new Response(JSON.stringify(body), {
        status: response.status,
        statusText: response.statusText,
      }),
    );
    throw new Error(error.message || `Request gagal (${response.status})`);
  }
  return body;
}

function rowsFrom<T>(body: JsonRecord): T[] {
  const nested = record(body.data);
  const value = Array.isArray(body.data)
    ? body.data
    : Array.isArray(nested.data)
      ? nested.data
      : Array.isArray(nested.rows)
        ? nested.rows
        : [];
  return value as T[];
}

function listMeta<T>(
  body: JsonRecord,
  rows: T[],
  page: number,
  perPage: number,
): CustomerServiceList<T> {
  const nested = record(body.data);
  const meta = record(body.meta ?? nested.meta);
  const reportedTotal = meta.total ?? meta.total_items ?? body.total;
  const totalKnown = reportedTotal !== undefined && reportedTotal !== null;
  const total = numberValue(reportedTotal, rows.length);
  const actualPage = numberValue(meta.current_page ?? meta.page, page);
  const actualPerPage = numberValue(
    meta.per_page ?? meta.page_size ?? meta.limit,
    perPage,
  );
  return {
    rows,
    total,
    totalKnown,
    page: actualPage,
    perPage: actualPerPage,
    totalPages: numberValue(
      meta.total_pages,
      Math.max(1, Math.ceil(total / actualPerPage)),
    ),
  };
}

async function list<T>(
  endpoint: string,
  token: string,
  spec: JsonRecord,
): Promise<CustomerServiceList<T>> {
  const page = numberValue(spec.page, 1);
  const perPage = numberValue(spec.per_page, 20);
  const response = await apiFetch(
    getQueryUrl(endpoint, spec),
    { cache: "no-store" },
    token,
  );
  const body = await json(response);
  const rows = rowsFrom<T>(body);
  return listMeta(body, rows, page, perPage);
}

export interface FeedbackFilters {
  page?: number;
  perPage?: number;
  search?: string;
  searchField?: "name" | "description";
  type?: FeedbackType | "";
  status?: FeedbackStatus | "";
  category?: string;
}

export function listFeedback(token: string, filters: FeedbackFilters = {}) {
  const triples: unknown[] = [];
  if (filters.type) triples.push(["type", "=", filters.type]);
  if (filters.status) triples.push(["status_feedback", "=", filters.status]);
  if (filters.category) triples.push(["category", "=", filters.category]);
  if (filters.search?.trim())
    triples.push([
      filters.searchField ?? "name",
      "like",
      `%${filters.search.trim()}%`,
    ]);
  const spec: JsonRecord = {
    fields: [
      "id",
      "name",
      "type",
      "category",
      "category.feedback_category_name",
      "description",
      "status_feedback",
      "last_reply_at",
      "last_reply_by",
      "last_reply_by.full_name",
      "closed_at",
      "closed_by",
      "closed_by.full_name",
      "file_attachment",
      "created_by",
      "created_by.full_name",
      "created_at",
      "updated_at",
    ],
    page: filters.page ?? 1,
    per_page: filters.perPage ?? 20,
    with_total: true,
    order_by: [
      ["last_reply_at", "desc"],
      ["created_at", "desc"],
      ["name", "desc"],
    ],
  };
  if (triples.length) spec.filters = triples;
  return list<Feedback>(API_CONFIG.ENDPOINTS.FEEDBACK, token, spec);
}

export async function getFeedback(
  token: string,
  name: string,
): Promise<Feedback> {
  const response = await apiFetch(
    getQueryUrl(
      `${API_CONFIG.ENDPOINTS.FEEDBACK}/${encodeURIComponent(name)}`,
      {
        fields: [
          "*",
          "category.feedback_category_name",
          "created_by.full_name",
          "last_reply_by.full_name",
          "closed_by.full_name",
        ],
      },
    ),
    { cache: "no-store" },
    token,
  );
  const body = await json(response);
  return record(body.data ?? body) as unknown as Feedback;
}

export function listMessages(
  token: string,
  feedback: string | number,
  page = 1,
  perPage = 50,
) {
  return list<FeedbackMessage>(API_CONFIG.ENDPOINTS.FEEDBACK_MESSAGE, token, {
    fields: [
      "id",
      "is_read",
      "message",
      "sender_type",
      "read_at",
      "feedback_message_attachment",
      "created_at",
      "created_by",
      "created_by.full_name",
    ],
    filters: [["feedback", "=", feedback]],
    page,
    per_page: perPage,
    with_total: true,
    order_by: [
      ["created_at", "asc"],
      ["id", "asc"],
    ],
  });
}

export async function listAllMessages(
  token: string,
  feedback: string | number,
) {
  const first = await listMessages(token, feedback, 1, 100);
  if (first.totalPages <= 1) return first;
  const rest = await Promise.all(
    Array.from({ length: first.totalPages - 1 }, (_, index) =>
      listMessages(token, feedback, index + 2, 100),
    ),
  );
  return { ...first, rows: [first, ...rest].flatMap((page) => page.rows) };
}

export async function replyFeedback(
  token: string,
  feedback: string | number,
  message: string,
) {
  const response = await apiFetch(
    getResourceUrl(API_CONFIG.ENDPOINTS.FEEDBACK_MESSAGE),
    {
      method: "POST",
      body: JSON.stringify({ feedback, sender_type: "Admin", message }),
    },
    token,
  );
  return json(response);
}

export async function markFeedbackReplied(
  token: string,
  id: string | number,
) {
  const response = await apiFetch(
    getResourceUrl(
      API_CONFIG.ENDPOINTS.FEEDBACK,
      encodeURIComponent(String(id)),
    ),
    {
      method: "PUT",
      body: JSON.stringify({ status_feedback: "Dibalas" }),
    },
    token,
  );
  return json(response);
}

export async function markCustomerMessagesRead(
  token: string,
  messages: FeedbackMessage[],
) {
  const unread = messages.filter(
    (item) => item.sender_type === "Customer" && !Boolean(item.is_read),
  );
  await Promise.all(
    unread.map(async (item) => {
      const id = item.id;
      if (id === undefined || id === null || String(id) === "") return;
      const response = await apiFetch(
        getResourceUrl(
          API_CONFIG.ENDPOINTS.FEEDBACK_MESSAGE,
          encodeURIComponent(String(id)),
        ),
        { method: "PUT", body: JSON.stringify({ is_read: 1 }) },
        token,
      );
      await json(response);
    }),
  );
}

export async function closeFeedback(token: string, name: string) {
  const response = await apiFetch(
    getResourceUrl(API_CONFIG.ENDPOINTS.FEEDBACK, encodeURIComponent(name)),
    { method: "PUT", body: JSON.stringify({ status_feedback: "Selesai" }) },
    token,
  );
  return json(response);
}

export function listCategories(token: string, includeDisabled = true) {
  const spec: JsonRecord = {
    fields: [
      "id",
      "name",
      "feedback_category_name",
      "type",
      "disabled",
      "description",
    ],
    page: 1,
    per_page: 500,
    with_total: true,
    order_by: [["feedback_category_name", "asc"]],
  };
  if (!includeDisabled) spec.filters = [["disabled", "=", 0]];
  return list<FeedbackCategory>(
    API_CONFIG.ENDPOINTS.FEEDBACK_CATEGORY,
    token,
    spec,
  );
}

export async function saveCategory(
  token: string,
  payload: Pick<
    FeedbackCategory,
    "feedback_category_name" | "type" | "description" | "disabled"
  >,
  id?: string | number,
) {
  const isUpdate = id !== undefined && id !== null && String(id) !== "";
  const response = await apiFetch(
    getResourceUrl(
      API_CONFIG.ENDPOINTS.FEEDBACK_CATEGORY,
      isUpdate ? encodeURIComponent(String(id)) : undefined,
    ),
    { method: isUpdate ? "PUT" : "POST", body: JSON.stringify(payload) },
    token,
  );
  return json(response);
}

export async function downloadFeedbackAttachment(
  token: string,
  attachment: string,
) {
  const url = attachment.startsWith("http")
    ? attachment
    : `${API_CONFIG.FILE_BASE_URL}${attachment.startsWith("/") ? "" : "/files/"}${attachment}`;
  const response = await apiFetch(url, {}, token);
  if (!response.ok) throw new Error((await handleApiError(response)).message);
  return response.blob();
}

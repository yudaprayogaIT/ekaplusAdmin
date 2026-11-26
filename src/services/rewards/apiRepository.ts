import { apiFetch, getApiUrl, getQueryUrl, getResourceUrl } from "@/config/api";
import { REWARDS_RESOURCE_ENDPOINTS } from "@/config/rewardsBenefits";
import type {
  DemoRecord,
  RewardsActionResult,
  RewardsListOptions,
  RewardsListResult,
  RewardsRepository,
} from "@/types/rewardsBenefits";

function endpoint(resource: string): string {
  const value = REWARDS_RESOURCE_ENDPOINTS[resource];
  if (!value) throw new Error(`Resource ${resource} belum dipetakan ke API.`);
  return value;
}

async function body(response: Response): Promise<Record<string, unknown>> {
  const parsed = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  const nested =
    parsed.data && typeof parsed.data === "object" && !Array.isArray(parsed.data)
      ? (parsed.data as Record<string, unknown>)
      : {};
  const failed =
    !response.ok ||
    parsed.status === "failed" ||
    parsed.status === "error" ||
    Boolean(parsed.error_code || nested.error_code);
  if (failed) {
    throw new Error(
      String(
        nested.error_message ||
          parsed.error_message ||
          nested.message ||
          parsed.message ||
          `Request gagal (${response.status})`,
      ),
    );
  }
  return parsed;
}

export class ApiRewardsRepository implements RewardsRepository {
  readonly mode = "api" as const;
  constructor(private readonly token: string) {}

  async getMeta() {
    return null;
  }

  async list<T extends DemoRecord = DemoRecord>(
    resource: string,
    options: RewardsListOptions = {},
  ): Promise<RewardsListResult<T>> {
    if (resource === "loyalty_reward_master") {
      const resources = ["loyalty_reward_type", "loyalty_reward_category", "loyalty_reward_partner"];
      const results: RewardsListResult<DemoRecord>[] = await Promise.all(
        resources.map((name) => this.list<DemoRecord>(name, { ...options, page: 1, perPage: 100 })),
      );
      const rows: DemoRecord[] = results.flatMap((result, index) =>
        result.rows.map((row) => ({ ...row, master_type: resources[index].replace("loyalty_reward_", "").toUpperCase(), resource: resources[index] })),
      );
      return { rows: rows as T[], total: rows.length, page: 1, perPage: rows.length || 1 };
    }
    const page = options.page || 1;
    const perPage = options.perPage || 25;
    const filters = Object.entries({ status: options.status, ...options.filters })
      .filter(([, value]) => value !== undefined && value !== "")
      .map(([field, value]) => [field, "=", value]);
    const response = await apiFetch(
      getQueryUrl(endpoint(resource), {
        fields: ["*"],
        page,
        per_page: perPage,
        search: options.search || undefined,
        filters: filters.length ? filters : undefined,
        order_by: [["id", "desc"]],
      }),
      { cache: "no-store" },
      this.token,
    );
    const parsed = await body(response);
    const data = parsed.data;
    const envelope =
      data && typeof data === "object" && !Array.isArray(data)
        ? (data as Record<string, unknown>)
        : {};
    const rows = (Array.isArray(data)
      ? data
      : Array.isArray(envelope.rows)
        ? envelope.rows
        : Array.isArray(envelope.data)
          ? envelope.data
          : []) as T[];
    const meta = (parsed.meta || envelope.meta || {}) as Record<string, unknown>;
    return {
      rows,
      total: Number(meta.total ?? meta.total_items ?? rows.length),
      page: Number(meta.page ?? meta.current_page ?? page),
      perPage: Number(meta.per_page ?? perPage),
    } satisfies RewardsListResult<T>;
  }

  async get<T extends DemoRecord>(resource: string, id: string | number) {
    const response = await apiFetch(
      getResourceUrl(endpoint(resource), id),
      { cache: "no-store" },
      this.token,
    );
    const parsed = await body(response);
    return (parsed.data || parsed) as T;
  }

  async save<T extends DemoRecord>(resource: string, payload: DemoRecord, id?: string | number) {
    const actualResource = resource === "loyalty_reward_master" ? String(payload.resource || "") : resource;
    if (!actualResource) throw new Error("Jenis master reward wajib dipilih.");
    const writable = { ...payload };
    delete writable.resource;
    const response = await apiFetch(
      getResourceUrl(endpoint(actualResource), id),
      { method: id === undefined ? "POST" : "PUT", body: JSON.stringify(writable) },
      this.token,
    );
    const parsed = await body(response);
    return {
      data: (parsed.data || parsed) as T,
      message: String(parsed.message || "Data berhasil disimpan"),
    };
  }

  async remove(resource: string, id: string | number) {
    const response = await apiFetch(
      getResourceUrl(endpoint(resource), id),
      { method: "DELETE" },
      this.token,
    );
    const parsed = await body(response);
    return { data: (parsed.data || parsed) as DemoRecord, message: String(parsed.message || "Data dihapus") };
  }

  async action<T>(resource: string, action: string, payload: DemoRecord = {}) {
    const response = await apiFetch(
      getApiUrl(`/api/resource/${resource}/method/${action}`),
      { method: "POST", body: JSON.stringify(payload) },
      this.token,
    );
    const parsed = await body(response);
    return {
      data: (parsed.data || parsed) as T,
      message: String(parsed.message || "Action berhasil"),
    } satisfies RewardsActionResult<T>;
  }

  async reset() {
    throw new Error("Reset Demo tidak tersedia pada API Mode.");
  }
}


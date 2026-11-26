import { REWARDS_MOCK_API_URL } from "@/config/rewardsBenefits";
import type { DemoRecord, RewardsListOptions, RewardsRepository } from "@/types/rewardsBenefits";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${REWARDS_MOCK_API_URL}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  const body = (await response.json().catch(() => ({}))) as { data?: T; message?: string };
  if (!response.ok) throw new Error(body.message || `Mock API gagal (${response.status})`);
  return body.data as T;
}

export class HttpDemoRewardsRepository implements RewardsRepository {
  readonly mode = "mock-api" as const;
  getMeta() { return request<Awaited<ReturnType<RewardsRepository["getMeta"]>>>("/demo/meta"); }
  list<T extends DemoRecord>(resource: string, options: RewardsListOptions = {}) {
    const query = new URLSearchParams(Object.entries(options).filter(([, value]) => typeof value !== "object" && value !== undefined).map(([key, value]) => [key, String(value)]));
    return request<Awaited<ReturnType<RewardsRepository["list"]>>>(`/api/resource/${resource}?${query}`).then((value) => value as { rows: T[]; total: number; page: number; perPage: number });
  }
  get<T extends DemoRecord>(resource: string, id: string | number) { return request<T>(`/api/resource/${resource}/${id}`); }
  save<T extends DemoRecord>(resource: string, payload: DemoRecord, id?: string | number) { return request<{ data: T; message: string }>(`/api/resource/${resource}${id === undefined ? "" : `/${id}`}`, { method: id === undefined ? "POST" : "PUT", body: JSON.stringify(payload) }); }
  remove(resource: string, id: string | number) { return request<{ data: DemoRecord; message: string }>(`/api/resource/${resource}/${id}`, { method: "DELETE" }); }
  action<T>(resource: string, action: string, payload: DemoRecord = {}) { return request<{ data: T; message: string }>(`/api/resource/${resource}/method/${action}`, { method: "POST", body: JSON.stringify(payload) }); }
  async reset() { await request("/demo/reset", { method: "POST" }); }
}


import { apiFetch, getQueryUrl } from "@/config/api";

export async function fetchEntityRows<T>(params: {
  endpoint: string;
  ids: number[];
  fields: string[];
  token: string;
}): Promise<T[]> {
  if (params.ids.length === 0) return [];
  const response = await apiFetch(
    getQueryUrl(params.endpoint, {
      fields: params.fields,
      filters: [["id", "in", params.ids]],
      limit: params.ids.length,
    }),
    { method: "GET", cache: "no-store" },
    params.token,
  );
  if (!response.ok) return [];
  const json = await response.json();
  return Array.isArray(json?.data) ? (json.data as T[]) : [];
}

import { apiFetch, getApiUrl } from "@/config/api";

export type SagaAction = "sync" | "rollback";

export function canResyncSaga(status?: string | null): boolean {
  return Boolean(status) && status?.toLowerCase() !== "completed";
}

export async function executeSagaAction(
  action: SagaAction,
  sagaId: string,
  token: string,
): Promise<void> {
  const endpoint = action === "sync" ? "recover" : "force-rollback";
  const response = await apiFetch(
    getApiUrl(`/api/saga/${endpoint}`),
    {
      method: "POST",
      cache: "no-store",
      body: JSON.stringify({ status: "Syncing", saga_id: sagaId }),
    },
    token,
  );

  if (!response.ok) {
    const body = await response.json().catch(() => null);
    const message = typeof body?.message === "string" ? body.message : "";
    throw new Error(`HTTP ${response.status}${message ? `: ${message}` : ""}`);
  }
}

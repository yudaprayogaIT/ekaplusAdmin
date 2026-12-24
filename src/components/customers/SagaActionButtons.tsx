import { FaSyncAlt, FaTimesCircle } from "react-icons/fa";
import { canResyncSaga, type SagaAction } from "@/services/sagaService";

interface SagaActionButtonsProps {
  sagaStatus?: string | null;
  sagaId?: string | null;
  canManage: boolean;
  pendingAction: SagaAction | null;
  disabled: boolean;
  onAction: (action: SagaAction) => void;
}

export function SagaActionButtons({
  sagaStatus,
  sagaId,
  canManage,
  pendingAction,
  disabled,
  onAction,
}: SagaActionButtonsProps) {
  const buttonClass =
    "inline-flex items-center gap-2 rounded-full border-2 px-3 py-1.5 text-sm font-semibold transition-all disabled:cursor-not-allowed";
  const readOnlyClass = "border-gray-200 bg-gray-100 text-gray-500";
  const permissionTitle = canManage
    ? undefined
    : "Hanya Administrator yang dapat menjalankan Saga";

  return (
    <>
      {sagaStatus && (
        <span className="rounded-full border-2 border-blue-200 bg-white px-3 py-1.5 text-sm font-semibold text-blue-700">
          Saga: {sagaStatus}
        </span>
      )}
      {canResyncSaga(sagaStatus) && (
        <button
          type="button"
          onClick={() => onAction("sync")}
          disabled={!canManage || !sagaId || disabled || pendingAction !== null}
          title={
            permissionTitle ?? (!sagaId ? "Saga ID belum tersedia" : undefined)
          }
          className={`${buttonClass} ${canManage && sagaId ? "border-blue-200 bg-white text-blue-700 hover:bg-blue-50" : readOnlyClass}`}
        >
          <FaSyncAlt className={pendingAction === "sync" ? "animate-spin" : ""} />
          <span>{pendingAction === "sync" ? "Syncing..." : "Resync"}</span>
        </button>
      )}
      {sagaId && (
        <button
          type="button"
          onClick={() => onAction("rollback")}
          disabled={!canManage || disabled || pendingAction !== null}
          title={permissionTitle}
          className={`${buttonClass} ${canManage ? "border-rose-200 bg-white text-rose-700 hover:bg-rose-50" : readOnlyClass}`}
        >
          <FaTimesCircle />
          <span>{pendingAction === "rollback" ? "Rolling back..." : "Rollback"}</span>
        </button>
      )}
    </>
  );
}

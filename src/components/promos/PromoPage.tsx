"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import Snackbar from "@mui/material/Snackbar";
import Alert from "@mui/material/Alert";
import { useAuth } from "@/contexts/AuthContext";
import ErrorMessage from "@/components/ui/ErrorMessage";
import { getPromo } from "@/services/promoService";
import type { PromoRecord } from "@/types/promo";
import { usePromoAccess } from "./promoAccess";
import PromoDetail from "./PromoDetail";
import PromoForm from "./PromoForm";
import PromoList, { PromoLoading, PromoError } from "./PromoList";
import { promoButton } from "./promoStyles";

function RecordPage({
  id, token, edit, canEdit, now, onClose, onSaved,
}: {
  id: string;
  token: string;
  edit: boolean;
  canEdit: boolean;
  now: number;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const [record, setRecord] = useState<PromoRecord | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    void getPromo(token, id, controller.signal)
      .then((promo) => {
        if (!controller.signal.aborted) setRecord(promo);
      })
      .catch((cause: Error) => {
        if (!controller.signal.aborted) setError(cause);
      });
    return () => controller.abort();
  }, [token, id, attempt]);

  if (error) return <PromoError error={error} retry={() => { setError(null); setAttempt((value) => value + 1); }} />;
  if (!record) return <PromoLoading />;
  const validScope = (scope: unknown, children: unknown) => scope === "All" ||
    (scope === "Selected" && Array.isArray(children));
  const hasIncompleteScope = !validScope(record.branch_scope, record.branches) ||
    !validScope(record.customer_scope, record.customers);
  if (edit && hasIncompleteScope) return <ErrorMessage
    title="Cakupan promo belum dapat dimuat"
    message="Muat ulang detail sebelum mengedit agar target promo tetap tersimpan."
    onRetry={() => { setRecord(null); setAttempt((value) => value + 1); }}
  />;
  if (edit) return <PromoForm key={String(record.id)} original={record} token={token} onClose={onClose} onSaved={onSaved} />;
  return <PromoDetail record={record} token={token} canEdit={canEdit} now={now} />;
}

export default function PromoPage() {
  const { token } = useAuth();
  const canManagePromo = usePromoAccess();
  const router = useRouter();
  const params = useSearchParams();
  const id = params.get("id")?.trim();
  const create = !id && params.get("create") === "1";
  const edit = Boolean(id && params.get("edit") === "1");
  const [notice, setNotice] = useState("");
  const [now, setNow] = useState(() => Date.now());
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const canRead = canManagePromo("read");
  const canCreate = canManagePromo("create");
  const canEdit = canManagePromo("update");
  const canDelete = canManagePromo("delete");
  const toList = () => router.replace("/promos/");
  const onSaved = (message: string) => {
    setNotice(message);
    setRefresh((value) => value + 1);
    toList();
  };

  if (!token || !canRead || (create && !canCreate) || (edit && !canEdit)) return (
    <div className="space-y-4">
      {canRead && <Link href="/promos/" className={promoButton}>Kembali ke Promo</Link>}
      <ErrorMessage errorCode={403} message="Akun Anda belum memiliki izin untuk membuka halaman Promo ini." showRetry={false} />
    </div>
  );

  return (
    <div className="space-y-4">
      {id && !edit && <Link href="/promos/" className={promoButton}>Kembali ke Promo</Link>}
      {id ? (
        <RecordPage key={`${id}:${edit}`} id={id} token={token} edit={edit} canEdit={canEdit} now={now}
          onClose={() => router.replace(`/promos/?id=${encodeURIComponent(id)}`)} onSaved={onSaved} />
      ) : create ? (
        <PromoForm token={token} onClose={toList} onSaved={onSaved} />
      ) : (
        <PromoList key={refresh} token={token} now={now} canCreate={canCreate} canEdit={canEdit} canDelete={canDelete}
          onAdd={() => router.push("/promos/?create=1")} notify={setNotice} />
      )}
      <Snackbar open={Boolean(notice)} autoHideDuration={4500} onClose={() => setNotice("")}>
        <Alert severity="success" variant="filled" onClose={() => setNotice("")}>{notice}</Alert>
      </Snackbar>
    </div>
  );
}

"use client";

import { useEffect, useMemo, useState } from "react";
import { customerLevels, type CustomerLevel, type LookupOption, type PromoDraft, type PromoErrors } from "@/types/promo";
import { lookupPromoMaster } from "@/services/promoService";
import EntityTable from "@/components/entity-management/EntityTable";
import PromoLookupSelect from "./PromoLookupSelect";
import { customerKey } from "@/utils/promoModel";
import { promoAction, promoInput, promoPanel } from "./promoStyles";

export type ChangeDraft = <K extends keyof PromoDraft>(field: K, value: PromoDraft[K]) => void;

export function useMasterLabels(token: string, kind: "Branch" | "Item", ids: string[]) {
  const idList = JSON.stringify([...new Set(ids.filter(Boolean))]);
  const [labels, setLabels] = useState<Record<string, LookupOption>>({});
  useEffect(() => {
    const references: string[] = JSON.parse(idList);
    if (!references.length) return;
    const controller = new AbortController();
    const requests = [];
    for (let index = 0; index < references.length; index += 20) {
      requests.push(lookupPromoMaster(token, kind, "", 1, controller.signal, references.slice(index, index + 20)));
    }
    void Promise.allSettled(requests).then((results) => {
      if (controller.signal.aborted) return;
      const entries = results.flatMap((result) => result.status === "fulfilled" ? result.value.options : []);
      setLabels((current) => ({ ...current, ...Object.fromEntries(entries.map((row) => [row.id, row])) }));
    });
    return () => controller.abort();
  }, [token, kind, idList]);
  return labels;
}

export default function PromoScopes({
  token, draft, errors, change,
}: { token: string; draft: PromoDraft; errors: PromoErrors; change: ChangeDraft }) {
  const [level, setLevel] = useState<CustomerLevel>("NBID");
  const [pickedBranches, setPickedBranches] = useState<Record<string, LookupOption>>({});
  const branches = useMasterLabels(token, "Branch", [
    ...draft.branches.map((row) => row.branch),
    ...draft.customers.map((row) => row.branch || ""),
  ]);
  const selectedBranches = useMemo(() => draft.branches.map(({ branch }) => (
    pickedBranches[branch] ?? branches[branch] ?? { id: branch, label: branch }
  )), [draft.branches, pickedBranches, branches]);
  const selectedCustomers = useMemo(() => draft.customers.filter((row) => row.level === level).map((row) => ({
    id: row.customer_id,
    label: row.customer_name,
    branch: row.branch,
  })), [draft.customers, level]);

  function customerOptionKey(option: LookupOption) {
    return customerKey({ level, customer_id: option.id, branch: option.branch });
  }

  function branchLabel(id: string) {
    const option = pickedBranches[id] ?? branches[id];
    return option ? [option.label, option.code].filter(Boolean).join(" · ") : id;
  }

  return (
    <>
      <section className={`${promoPanel} space-y-4`}>
        <h2 className="font-semibold">Cakupan Cabang</h2>
        <label className="block max-w-xs text-sm font-medium">
          Cabang yang berlaku
          <select id="branch_scope" className={`${promoInput} mt-1`} value={draft.branch_scope} onChange={(event) => {
            change("branch_scope", event.target.value === "Selected" ? "Selected" : "All");
          }}>
            <option value="All">Semua Cabang</option>
            <option value="Selected">Cabang Terpilih</option>
          </select>
        </label>
        {draft.branch_scope === "Selected" && (
          <>
            <PromoLookupSelect
              id="branches" token={token} kind="Branch" label="Cari dan pilih cabang" error={errors.branches}
              multiple value={selectedBranches}
              onToggle={(option) => {
                const remaining = draft.branches.filter((row) => row.branch !== option.id);
                if (remaining.length < draft.branches.length) {
                  change("branches", remaining);
                  return;
                }
                setPickedBranches((current) => ({ ...current, [option.id]: option }));
                change("branches", [...draft.branches, { branch: option.id }]);
              }}
            />
            {draft.branches.length > 0 && (
              <ul className="divide-y divide-gray-200 text-sm">
                {draft.branches.map((row, index) => (
                  <li key={row.id ?? row.name ?? index} className="flex items-center justify-between gap-3 py-1">
                    <span>{branchLabel(row.branch) || "Cabang tidak valid"}</span>
                    <button type="button" className={promoAction} aria-label={`Hapus cabang ${branchLabel(row.branch)}`}
                      onClick={() => change("branches", draft.branches.filter((_, position) => position !== index))}>
                      Hapus
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>
      <section className={`${promoPanel} space-y-4`}>
        <h2 className="font-semibold">Cakupan Customer</h2>
        <label className="block max-w-xs text-sm font-medium">
          Customer yang berlaku
          <select id="customer_scope" className={`${promoInput} mt-1`} value={draft.customer_scope} onChange={(event) => {
            change("customer_scope", event.target.value === "Selected" ? "Selected" : "All");
          }}>
            <option value="All">Semua Customer</option>
            <option value="Selected">Customer Terpilih</option>
          </select>
        </label>
        {draft.customer_scope === "Selected" && (
          <>
            <div className="grid items-end gap-4 sm:grid-cols-[minmax(8rem,12rem)_1fr]">
              <label className="text-sm font-medium">
                Level Customer
                <select className={`${promoInput} mt-1`} value={level} onChange={(event) => setLevel(event.target.value as CustomerLevel)}>
                  {customerLevels.map((value) => <option key={value}>{value}</option>)}
                </select>
              </label>
              <PromoLookupSelect
                key={level}
                id="customers" token={token} kind={level} label={`Cari dan pilih ${level}`} error={errors.customers}
                multiple value={selectedCustomers} optionKey={customerOptionKey}
                onToggle={(option) => {
                  const key = customerOptionKey(option);
                  const remaining = draft.customers.filter((row) => customerKey(row) !== key);
                  if (remaining.length < draft.customers.length) {
                    change("customers", remaining);
                    return;
                  }
                  const target = {
                    level,
                    customer_id: option.id,
                    customer_name: option.label,
                    ...(option.branch ? { branch: option.branch } : {}),
                  };
                  if (option.branch && option.branchLabel) {
                    const branch = { id: option.branch, label: option.branchLabel };
                    setPickedBranches((current) => ({ ...current, [branch.id]: branch }));
                  }
                  change("customers", [...draft.customers, target]);
                }}
              />
            </div>
            {draft.customers.length > 0 && (
              <EntityTable
                rows={draft.customers.map((row, index) => ({ ...row, index }))}
                getRowKey={(row) => row.id ?? row.name ?? row.index}
                columns={[
                  { key: "level", header: "Level", render: (row) => row.level },
                  { key: "id", header: "Customer ID", render: (row) => row.customer_id },
                  { key: "name", header: "Nama Customer", render: (row) => row.customer_name || "—" },
                  { key: "branch", header: "Cabang", render: (row) => row.branch ? branchLabel(row.branch) : "—" },
                  { key: "action", header: "Aksi", render: (row) => (
                    <button className={promoAction} type="button" aria-label={`Hapus ${row.level} ${row.customer_id}`}
                      onClick={() => change("customers", draft.customers.filter((_, position) => position !== row.index))}>
                      Hapus
                    </button>
                  ) },
                ]}
              />
            )}
          </>
        )}
      </section>
    </>
  );
}

import seed from "@/mocks/rewards/rewards-demo.json";
import type {
  DemoMeta,
  DemoRecord,
  RewardsActionResult,
  RewardsDemoState,
  RewardsListOptions,
  RewardsRepository,
} from "@/types/rewardsBenefits";

const STORAGE_KEY = "ekaplus_rewards_demo_v1";
export const REWARDS_DEMO_CHANGE_EVENT = "ekaplus:rewards-demo-change";

const MASTER_RESOURCES = [
  "loyalty_reward_type",
  "loyalty_reward_category",
  "loyalty_reward_partner",
] as const;

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function array(state: RewardsDemoState, resource: string): DemoRecord[] {
  const value = state[resource];
  return Array.isArray(value) ? (value as DemoRecord[]) : [];
}

function sameId(left: unknown, right: unknown): boolean {
  return String(left) === String(right);
}

function find(state: RewardsDemoState, resource: string, id: unknown) {
  return array(state, resource).find((row) => sameId(row.id, id));
}

function label(row: DemoRecord | undefined, ...keys: string[]): string {
  if (!row) return "—";
  for (const key of keys) {
    const value = row[key];
    if (typeof value === "string" && value) return value;
  }
  return row.name ? String(row.name) : `#${String(row.id ?? "-")}`;
}

function nextId(rows: DemoRecord[]): number {
  return rows.reduce((max, row) => Math.max(max, Number(row.id) || 0), 0) + 1;
}

function maskVoucherCode(code: unknown): string {
  const value = String(code || "");
  if (value.length < 8) return "••••••••";
  return `${value.slice(0, 4)}-••••-${value.slice(-3)}`;
}

function addDays(iso: string, days: number): string {
  const date = new Date(iso);
  date.setDate(date.getDate() + days);
  return date.toISOString();
}

function derivedRow(state: RewardsDemoState, resource: string, row: DemoRecord): DemoRecord {
  const gp = find(state, "group_parent", row.gpid);
  const branch = find(state, "branch", row.branch_id);
  const bc = find(state, "branch_customer", row.bcid);
  if (resource === "program_participant") {
    const program = find(state, "program", row.program_id);
    const targets = Array.isArray(program?.targets) ? (program.targets as DemoRecord[]) : [];
    const target = targets[0];
    const progress = Number(row.progress_value || 0);
    const threshold = Number(target?.threshold || 0);
    return {
      ...row,
      program_name: label(program, "program_name"),
      gp_name: label(gp, "customer_name"),
      target_value: threshold,
      progress_percent: threshold ? (progress / threshold) * 100 : 0,
    };
  }
  if (resource === "program_award") {
    const participant = find(state, "program_participant", row.participant_id);
    const program = find(state, "program", participant?.program_id);
    const owner = find(state, "group_parent", participant?.gpid);
    const snapshot = (row.reward_snapshot || {}) as DemoRecord;
    return {
      ...row,
      status: typeof row.fulfillment_status === "string" ? row.fulfillment_status : undefined,
      program_name: label(program, "program_name"),
      gp_name: label(owner, "customer_name"),
      reward_name: snapshot.reward_name || "—",
    };
  }
  if (resource === "promo_application") {
    return {
      ...row,
      promo_name: label(find(state, "promo", row.promo_id), "promo_name"),
      gp_name: label(gp, "customer_name"),
      branch_name: label(branch, "branch_name"),
    };
  }
  if (resource === "loyalty_point_ledger") {
    const earned = Number(row.earned_point || 0);
    const used = Number(row.used_point || 0);
    const reserved = Number(row.reserved_point || 0);
    const levels = array(state, "loyalty_level")
      .filter((level) => !level.disabled && Number(level.min_point || 0) <= earned)
      .sort((a, b) => Number(b.min_point) - Number(a.min_point));
    return {
      ...row,
      gp_name: label(gp, "customer_name"),
      level_name: label(levels[0], "level_name"),
      available_point: earned - used - reserved,
    };
  }
  if (resource === "loyalty_reward") {
    return {
      ...row,
      category_name: label(find(state, "loyalty_reward_category", row.reward_category), "category_name"),
      type_name: label(find(state, "loyalty_reward_type", row.reward_type), "type_name"),
      partner_name: label(find(state, "loyalty_reward_partner", row.reward_partner), "partner_name"),
      voucher_name: label(find(state, "voucher_template", row.voucher_template_id), "voucher_name"),
    };
  }
  if (resource === "loyalty_redemption") {
    return {
      ...row,
      gp_name: label(gp, "customer_name"),
      bc_name: label(bc, "name"),
      reward_name: label(find(state, "loyalty_reward", row.reward), "reward_name"),
    };
  }
  if (resource === "voucher_template") {
    const issued = array(state, "customer_voucher").filter((voucher) => sameId(voucher.voucher_template_id, row.id)).length;
    return { ...row, issued_count: issued, available_quota: row.stock_mode === "UNLIMITED" ? null : Math.max(0, Number(row.quota || 0) - issued) };
  }
  if (resource === "voucher_distribution_batch") {
    return { ...row, voucher_name: label(find(state, "voucher_template", row.voucher_template_id), "voucher_name") };
  }
  if (resource === "customer_voucher") {
    return {
      ...row,
      gp_name: label(gp, "customer_name"),
      voucher_name: label(find(state, "voucher_template", row.voucher_template_id), "voucher_name"),
      masked_code: maskVoucherCode(row.voucher_code),
    };
  }
  if (resource === "voucher_usage") {
    const voucher = find(state, "customer_voucher", row.customer_voucher_id);
    const owner = find(state, "group_parent", voucher?.gpid);
    return {
      ...row,
      gp_name: label(owner, "customer_name"),
      voucher_name: label(find(state, "voucher_template", voucher?.voucher_template_id), "voucher_name"),
      masked_code: maskVoucherCode(voucher?.voucher_code),
      branch_name: label(branch, "branch_name"),
      bc_name: label(bc, "name"),
    };
  }
  if (resource === "loyalty_calculation_batch") {
    const period = find(state, "loyalty_period", row.period_id);
    const calculations = array(state, "loyalty_calculation").filter((item) => sameId(item.batch_id, row.id));
    return { ...row, period_name: label(period, "period_name"), calculation_count: calculations.length };
  }
  return { ...row, gp_name: gp ? label(gp, "customer_name") : row.gp_name };
}

function searchable(row: DemoRecord): string {
  return Object.values(row)
    .filter((value) => ["string", "number"].includes(typeof value))
    .join(" ")
    .toLowerCase();
}

export class MockRewardsRepository implements RewardsRepository {
  readonly mode = "mock" as const;

  private load(): RewardsDemoState {
    if (typeof window === "undefined") return clone(seed) as RewardsDemoState;
    const persisted = window.localStorage.getItem(STORAGE_KEY);
    if (!persisted) return clone(seed) as RewardsDemoState;
    try {
      const parsed = JSON.parse(persisted) as RewardsDemoState;
      if (parsed.meta?.schema_version === seed.meta.schema_version) return parsed;
    } catch {
      // Invalid or old demo state is replaced deterministically below.
    }
    window.localStorage.removeItem(STORAGE_KEY);
    return clone(seed) as RewardsDemoState;
  }

  private commit(state: RewardsDemoState) {
    if (typeof window !== "undefined") {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      window.dispatchEvent(new Event(REWARDS_DEMO_CHANGE_EVENT));
    }
  }

  async getMeta(): Promise<DemoMeta> {
    return clone(this.load().meta);
  }

  async list<T extends DemoRecord>(resource: string, options: RewardsListOptions = {}) {
    const state = this.load();
    let rows: DemoRecord[];
    if (resource === "loyalty_reward_master") {
      rows = MASTER_RESOURCES.flatMap((name) =>
        array(state, name).map((row) => ({ ...row, master_type: name.replace("loyalty_reward_", "").toUpperCase(), resource: name })),
      );
    } else {
      rows = array(state, resource).map((row) => derivedRow(state, resource, row));
    }
    const search = options.search?.trim().toLowerCase();
    if (search) rows = rows.filter((row) => searchable(row).includes(search));
    if (options.status) rows = rows.filter((row) => String(row.status || "") === options.status);
    for (const [key, value] of Object.entries(options.filters || {})) {
      if (value !== undefined && value !== "") rows = rows.filter((row) => sameId(row[key], value));
    }
    rows.sort((a, b) => Number(b.id || 0) - Number(a.id || 0));
    const page = options.page || 1;
    const perPage = options.perPage || 25;
    return { rows: rows.slice((page - 1) * perPage, page * perPage) as T[], total: rows.length, page, perPage };
  }

  async get<T extends DemoRecord>(resource: string, id: string | number) {
    const state = this.load();
    const row = find(state, resource, id);
    if (!row) throw new Error("Data demo tidak ditemukan.");
    return derivedRow(state, resource, row) as T;
  }

  async save<T extends DemoRecord>(resource: string, payload: DemoRecord, id?: string | number) {
    const state = this.load();
    const actualResource = resource === "loyalty_reward_master" ? String(payload.resource || "loyalty_reward_category") : resource;
    const writable = { ...payload };
    delete writable.resource;
    const rows = array(state, actualResource);
    let saved: DemoRecord;
    if (id !== undefined) {
      const index = rows.findIndex((row) => sameId(row.id, id));
      if (index < 0) throw new Error("Data demo tidak ditemukan.");
      if (rows[index].status && rows[index].status !== "DRAFT" && ["program", "promo", "voucher_template", "loyalty_reward"].includes(actualResource)) {
        throw new Error("Master yang sudah aktif hanya dapat dinonaktifkan; aturan ekonomi tidak dapat diedit.");
      }
      saved = { ...rows[index], ...writable, id: rows[index].id };
      rows[index] = saved;
    } else {
      saved = { ...writable, id: nextId(rows), status: payload.status || "DRAFT" };
      rows.push(saved);
    }
    state[actualResource] = rows;
    this.commit(state);
    return { data: saved as T, message: id === undefined ? "Draft demo berhasil dibuat" : "Draft demo berhasil diperbarui" };
  }

  async remove(resource: string, id: string | number) {
    const state = this.load();
    const rows = array(state, resource);
    const row = rows.find((item) => sameId(item.id, id));
    if (!row) throw new Error("Data demo tidak ditemukan.");
    if (row.status !== "DRAFT") throw new Error("Hanya draft yang belum digunakan dapat dihapus.");
    state[resource] = rows.filter((item) => !sameId(item.id, id));
    this.commit(state);
    return { data: row, message: "Draft demo dihapus" };
  }

  async action<T>(resource: string, action: string, payload: DemoRecord = {}) {
    const state = this.load();
    const id = payload.id ?? payload[`${resource}_id`];
    if (resource === "loyalty_redemption" && (action === "approve" || action === "reject")) {
      return this.redemptionAction<T>(state, action, payload);
    }
    if (resource === "voucher_distribution_batch" && action === "distribute") {
      return this.distribute<T>(state, payload);
    }
    if (resource === "voucher_usage" && ["validate", "reserve", "finalize", "release"].includes(action)) {
      return this.voucherAction<T>(state, action, payload);
    }
    const rows = array(state, resource);
    const index = rows.findIndex((row) => sameId(row.id, id));
    if (index < 0) throw new Error("Data demo tidak ditemukan.");
    const row = rows[index];
    const transitions: Record<string, string> = {
      activate: "ACTIVE", deactivate: "INACTIVE", approve: "APPROVED", reject: "REJECTED",
      process: "PROCESSING", fulfill: "FULFILLED", finalize: "APPLIED", release: "RELEASED", reverse: "REVERSED", revoke: "REVOKED",
    };
    if (action === "activate" && row.status !== "DRAFT") throw new Error("Hanya draft dapat diaktifkan.");
    if (action === "activate" && resource === "program") {
      if (!row.program_name || !row.start_date || !row.end_date || !Array.isArray(row.targets) || row.targets.length === 0) throw new Error("Nama, periode, target dan hadiah program wajib lengkap.");
    }
    if (action === "activate" && resource === "promo") {
      if (!row.promo_name || !row.start_date || !row.end_date || !row.promo_type) throw new Error("Nama, periode dan benefit promo wajib lengkap.");
      if (row.promo_type === "PERCENT_DISCOUNT" && (Number(row.discount_percent) <= 0 || Number(row.discount_percent) > 100)) throw new Error("Diskon persen harus lebih dari 0 dan maksimal 100.");
    }
    if (action === "activate" && resource === "voucher_template") {
      if (!row.voucher_name || !row.voucher_type || !row.distribution_mode || !row.validity_mode) throw new Error("Definisi manfaat, channel dan validitas voucher wajib lengkap.");
      if (row.stock_mode !== "UNLIMITED" && Number(row.quota || 0) <= 0) throw new Error("Kuota voucher wajib lebih dari 0.");
    }
    if (action === "activate" && resource === "loyalty_reward") {
      const template = find(state, "voucher_template", row.voucher_template_id);
      if (!template || template.status !== "ACTIVE") throw new Error("Reward hanya dapat diaktifkan dengan template voucher aktif.");
    }
    const status = transitions[action];
    if (!status) throw new Error(`Action demo ${action} belum didukung.`);
    rows[index] = {
      ...row,
      status,
      ...(resource === "program_award" ? { fulfillment_status: status } : {}),
      action_note: payload.reason || payload.note,
      updated_at: state.meta.as_of,
    };
    state[resource] = rows;
    this.commit(state);
    return { data: rows[index] as T, message: `Status demo diubah menjadi ${status}` };
  }

  private redemptionAction<T>(state: RewardsDemoState, action: string, payload: DemoRecord): RewardsActionResult<T> {
    const rows = array(state, "loyalty_redemption");
    const index = rows.findIndex((row) => sameId(row.id, payload.id));
    if (index < 0) throw new Error("Redemption tidak ditemukan.");
    if (action === "approve" && rows[index].status === "COMPLETED") {
      return { data: rows[index] as T, message: "Redemption sudah selesai; voucher tidak diterbitkan ulang" };
    }
    if (action === "reject" && rows[index].status === "REJECTED") {
      return { data: rows[index] as T, message: "Redemption sudah ditolak" };
    }
    if (rows[index].status !== "PENDING") throw new Error("Redemption bukan lagi berstatus PENDING.");
    const redemption = rows[index];
    const ledger = array(state, "loyalty_point_ledger").find((row) => sameId(row.gpid, redemption.gpid));
    if (!ledger) throw new Error("Ledger GP tidak ditemukan.");
    const points = Number(redemption.point_used || 0);
    if (Number(ledger.reserved_point || 0) < points) throw new Error("Reserved point tidak konsisten.");
    ledger.reserved_point = Number(ledger.reserved_point || 0) - points;
    if (action === "approve") {
      ledger.used_point = Number(ledger.used_point || 0) + points;
      const reward = find(state, "loyalty_reward", redemption.reward);
      const template = find(state, "voucher_template", reward?.voucher_template_id);
      if (!reward || !template || template.status !== "ACTIVE") throw new Error("Template voucher aktif tidak ditemukan.");
      const vouchers = array(state, "customer_voucher");
      const issuedForTemplate = vouchers.filter((voucher) => sameId(voucher.voucher_template_id, template.id));
      if (template.stock_mode !== "UNLIMITED" && issuedForTemplate.length >= Number(template.quota || 0)) {
        throw new Error("Kuota template voucher habis.");
      }
      const issuedForGp = issuedForTemplate.filter((voucher) => sameId(voucher.gpid, redemption.gpid));
      if (Number(template.per_gp_limit || 0) > 0 && issuedForGp.length >= Number(template.per_gp_limit)) {
        throw new Error("Limit voucher per GP tercapai.");
      }
      const existing = vouchers.find((voucher) => sameId(voucher.source_id, redemption.id) && voucher.source_type === "LOYALTY_REDEMPTION");
      let voucher = existing;
      if (!voucher) {
        const voucherId = nextId(vouchers);
        voucher = {
          id: voucherId,
          voucher_template_id: template.id,
          gpid: redemption.gpid,
          source_type: "LOYALTY_REDEMPTION",
          source_id: redemption.id,
          source_unit: 1,
          voucher_code: `DEMO-ONLY-${String(redemption.gpid)}-${voucherId}`,
          status: "AVAILABLE",
          issued_at: state.meta.as_of,
          valid_to: addDays(state.meta.as_of, Number(template.valid_days || 0)),
          benefit_snapshot: {
            voucher_name: template.voucher_name,
            voucher_type: template.voucher_type,
            face_value: template.face_value,
            benefit_quantity: template.benefit_quantity,
            image: template.image,
          },
        };
        vouchers.push(voucher);
      }
      redemption.status = "COMPLETED";
      redemption.completed_at = state.meta.as_of;
      redemption.voucher_ids = [voucher.id];
      state.customer_voucher = vouchers;
    } else {
      redemption.status = "REJECTED";
      redemption.rejection_reason = payload.reason || "Ditolak pada demo";
    }
    state.loyalty_redemption = rows;
    this.commit(state);
    return { data: redemption as T, message: action === "approve" ? "Redemption disetujui dan satu voucher diterbitkan" : "Redemption ditolak dan reserved point dilepas" };
  }

  private distribute<T>(state: RewardsDemoState, payload: DemoRecord): RewardsActionResult<T> {
    const template = find(state, "voucher_template", payload.voucher_template_id);
    if (!template || template.status !== "ACTIVE" || template.distribution_mode !== "DIRECT") throw new Error("Pilih template DIRECT yang aktif.");
    const recipients = Array.isArray(payload.recipients) ? (payload.recipients as DemoRecord[]) : [];
    if (!recipients.length) throw new Error("Minimal satu penerima wajib dipilih.");
    const vouchers = array(state, "customer_voucher");
    const batches = array(state, "voucher_distribution_batch");
    const existingBatch = payload.idempotency_key
      ? batches.find((batch) => batch.idempotency_key === payload.idempotency_key)
      : undefined;
    if (existingBatch) return { data: existingBatch as T, message: "Batch yang sama sudah pernah diproses" };
    const requested = recipients.reduce((sum, item) => sum + Number(item.quantity || 1), 0);
    const available = template.stock_mode === "UNLIMITED" ? Infinity : Number(template.quota || 0) - vouchers.filter((v) => sameId(v.voucher_template_id, template.id)).length;
    if (requested > available) throw new Error("Kuota template tidak mencukupi.");
    const batchId = nextId(batches);
    const results: DemoRecord[] = [];
    for (const recipient of recipients) {
      if (!find(state, "group_parent", recipient.gpid)) throw new Error(`GP ${String(recipient.gpid)} tidak ditemukan.`);
      const existingForGp = vouchers.filter((voucher) => sameId(voucher.voucher_template_id, template.id) && sameId(voucher.gpid, recipient.gpid)).length;
      if (Number(template.per_gp_limit || 0) > 0 && existingForGp + Number(recipient.quantity || 1) > Number(template.per_gp_limit)) {
        throw new Error(`Limit voucher untuk GP ${String(recipient.gpid)} terlampaui.`);
      }
      for (let unit = 0; unit < Number(recipient.quantity || 1); unit += 1) {
        const voucherId = nextId(vouchers);
        vouchers.push({
          id: voucherId, voucher_template_id: template.id, gpid: recipient.gpid,
          source_type: "DIRECT_DISTRIBUTION", source_id: batchId, source_unit: unit + 1,
          voucher_code: `DEMO-DIRECT-${batchId}-${voucherId}`, status: "AVAILABLE",
          issued_at: state.meta.as_of, valid_to: addDays(state.meta.as_of, Number(template.valid_days || 0)),
          benefit_snapshot: { voucher_name: template.voucher_name, voucher_type: template.voucher_type, face_value: template.face_value, benefit_quantity: template.benefit_quantity, image: template.image },
        });
        results.push({ gpid: recipient.gpid, quantity: 1, voucher_id: voucherId });
      }
    }
    const batch = { id: batchId, voucher_template_id: template.id, status: "COMPLETED", total_recipients: recipients.length, success_count: recipients.length, failed_count: 0, reason: payload.reason || "APPRECIATION", recipients: results, created_at: state.meta.as_of, idempotency_key: payload.idempotency_key };
    batches.push(batch);
    state.customer_voucher = vouchers;
    state.voucher_distribution_batch = batches;
    this.commit(state);
    return { data: batch as T, message: `${requested} voucher demo berhasil didistribusikan` };
  }

  private voucherAction<T>(state: RewardsDemoState, action: string, payload: DemoRecord): RewardsActionResult<T> {
    const vouchers = array(state, "customer_voucher");
    const voucher = payload.voucher_code
      ? vouchers.find((row) => row.voucher_code === payload.voucher_code)
      : vouchers.find((row) => sameId(row.id, payload.customer_voucher_id));
    if (!voucher) throw new Error("Kode voucher tidak valid.");
    const template = find(state, "voucher_template", voucher.voucher_template_id);
    if (action === "validate") {
      if (voucher.status !== "AVAILABLE") throw new Error(`Voucher berstatus ${String(voucher.status)} dan tidak dapat digunakan.`);
      return { data: derivedRow(state, "customer_voucher", voucher) as T, message: `Voucher valid: ${label(template, "voucher_name")}` };
    }
    const usages = array(state, "voucher_usage");
    if (action === "reserve") {
      const prior = payload.idempotency_key ? usages.find((row) => row.idempotency_key === payload.idempotency_key) : undefined;
      if (prior) return { data: prior as T, message: "Reservasi yang sama sudah diproses" };
      if (voucher.status !== "AVAILABLE") throw new Error("Voucher sudah direservasi atau digunakan.");
      if (payload.source_doc_id && usages.some((row) => row.source_doc_id === payload.source_doc_id && row.status !== "RELEASED")) {
        throw new Error("Dokumen transaksi sudah digunakan pada reservasi lain.");
      }
      const usage = {
        id: nextId(usages), customer_voucher_id: voucher.id, bcid: payload.bcid || state.meta.default_bcid,
        branch_id: payload.branch_id || find(state, "branch_customer", payload.bcid || state.meta.default_bcid)?.branch_id,
        source_doc_type: payload.source_doc_type || "Sales Order", source_doc_id: payload.source_doc_id,
        status: "RESERVED", reserved_at: state.meta.as_of, reservation_id: `DEMO-RSV-${nextId(usages)}`, idempotency_key: payload.idempotency_key,
      };
      voucher.status = "RESERVED";
      usages.push(usage);
      state.voucher_usage = usages;
      this.commit(state);
      return { data: usage as T, message: "Voucher berhasil direservasi" };
    }
    const usage = usages.find((row) => sameId(row.id, payload.id) || sameId(row.customer_voucher_id, voucher.id));
    if (!usage || usage.status !== "RESERVED") throw new Error("Reservasi aktif tidak ditemukan.");
    if (action === "finalize") {
      if (!payload.source_doc_id && !usage.source_doc_id) throw new Error("Referensi dokumen wajib diisi.");
      usage.status = "COMPLETED";
      usage.finalized_at = state.meta.as_of;
      usage.source_doc_id = payload.source_doc_id || usage.source_doc_id;
      usage.evidence_ref = payload.evidence_ref || usage.source_doc_id;
      usage.actual_value = template?.face_value || template?.estimated_cost || 0;
      voucher.status = "USED";
    } else {
      usage.status = "RELEASED";
      usage.release_reason = payload.reason || "Dibatalkan pada demo";
      voucher.status = "AVAILABLE";
    }
    this.commit(state);
    return { data: usage as T, message: action === "finalize" ? "Voucher selesai digunakan" : "Reservasi voucher dilepas" };
  }

  async reset() {
    if (typeof window !== "undefined") {
      window.localStorage.removeItem(STORAGE_KEY);
      window.dispatchEvent(new Event(REWARDS_DEMO_CHANGE_EVENT));
    }
  }
}


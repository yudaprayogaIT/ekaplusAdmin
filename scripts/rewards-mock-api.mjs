#!/usr/bin/env node
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const fixturePath = fileURLToPath(new URL("../src/mocks/rewards/rewards-demo.json", import.meta.url));
const seed = JSON.parse(readFileSync(fixturePath, "utf8"));
const port = Number(process.env.REWARDS_MOCK_API_PORT || 4100);
let state = structuredClone(seed);

const rows = (resource) => Array.isArray(state[resource]) ? state[resource] : [];
const same = (a, b) => String(a) === String(b);
const find = (resource, id) => rows(resource).find((row) => same(row.id, id));
const nextId = (resource) => rows(resource).reduce((max, row) => Math.max(max, Number(row.id) || 0), 0) + 1;
const send = (response, status, data, message) => {
  response.writeHead(status, {
    "Content-Type": "application/json",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Demo-GPID, X-Demo-Role, X-Demo-Reset-Key",
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  });
  response.end(JSON.stringify(message ? { data, message } : { data }));
};
const fail = (response, status, message) => send(response, status, null, message);
const readBody = async (request) => {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  if (!chunks.length) return {};
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
};
const addDays = (iso, days) => {
  const date = new Date(iso);
  date.setDate(date.getDate() + Number(days || 0));
  return date.toISOString();
};
const mask = (code = "") => code.length < 8 ? "••••••••" : `${code.slice(0, 4)}-••••-${code.slice(-3)}`;
const enrich = (resource, row) => {
  const gp = find("group_parent", row.gpid);
  if (resource === "program_participant") {
    const program = find("program", row.program_id);
    const target = program?.targets?.[0];
    return { ...row, program_name: program?.program_name, gp_name: gp?.customer_name, target_value: target?.threshold, progress_percent: target?.threshold ? Number(row.progress_value || 0) / Number(target.threshold) * 100 : 0 };
  }
  if (resource === "loyalty_point_ledger") return { ...row, gp_name: gp?.customer_name, available_point: Number(row.earned_point || 0) - Number(row.used_point || 0) - Number(row.reserved_point || 0) };
  if (resource === "loyalty_redemption") return { ...row, gp_name: gp?.customer_name, reward_name: find("loyalty_reward", row.reward)?.reward_name };
  if (resource === "voucher_template") {
    const issued = rows("customer_voucher").filter((item) => same(item.voucher_template_id, row.id)).length;
    return { ...row, issued_count: issued, available_quota: row.stock_mode === "UNLIMITED" ? null : Math.max(0, Number(row.quota || 0) - issued) };
  }
  if (resource === "customer_voucher") return { ...row, gp_name: gp?.customer_name, voucher_name: find("voucher_template", row.voucher_template_id)?.voucher_name, masked_code: mask(row.voucher_code) };
  if (resource === "voucher_distribution_batch") return { ...row, voucher_name: find("voucher_template", row.voucher_template_id)?.voucher_name };
  if (resource === "promo_application") return { ...row, gp_name: gp?.customer_name, promo_name: find("promo", row.promo_id)?.promo_name, branch_name: find("branch", row.branch_id)?.branch_name };
  if (resource === "loyalty_reward") return { ...row, category_name: find("loyalty_reward_category", row.reward_category)?.category_name, type_name: find("loyalty_reward_type", row.reward_type)?.type_name, partner_name: find("loyalty_reward_partner", row.reward_partner)?.partner_name, voucher_name: find("voucher_template", row.voucher_template_id)?.voucher_name };
  if (resource === "voucher_usage") {
    const voucher = find("customer_voucher", row.customer_voucher_id);
    return { ...row, masked_code: mask(voucher?.voucher_code), gp_name: find("group_parent", voucher?.gpid)?.customer_name, voucher_name: find("voucher_template", voucher?.voucher_template_id)?.voucher_name, branch_name: find("branch", row.branch_id)?.branch_name };
  }
  return { ...row, gp_name: gp?.customer_name || row.gp_name };
};

function redemption(action, payload) {
  const item = find("loyalty_redemption", payload.id);
  if (!item) throw new Error("Redemption tidak ditemukan.");
  if (action === "approve" && item.status === "COMPLETED") return item;
  if (action === "reject" && item.status === "REJECTED") return item;
  if (item.status !== "PENDING") throw new Error("Redemption bukan PENDING.");
  const ledger = rows("loyalty_point_ledger").find((row) => same(row.gpid, item.gpid));
  const point = Number(item.point_used || 0);
  if (!ledger || Number(ledger.reserved_point || 0) < point) throw new Error("Reserved point tidak konsisten.");
  ledger.reserved_point -= point;
  if (action === "reject") {
    item.status = "REJECTED";
    item.rejection_reason = payload.reason;
    return item;
  }
  const reward = find("loyalty_reward", item.reward);
  const template = find("voucher_template", reward?.voucher_template_id);
  if (!template || template.status !== "ACTIVE") throw new Error("Template aktif tidak ditemukan.");
  const issued = rows("customer_voucher").filter((row) => same(row.voucher_template_id, template.id));
  if (template.stock_mode !== "UNLIMITED" && issued.length >= Number(template.quota || 0)) throw new Error("Kuota habis.");
  ledger.used_point += point;
  let voucher = issued.find((row) => row.source_type === "LOYALTY_REDEMPTION" && same(row.source_id, item.id));
  if (!voucher) {
    const id = nextId("customer_voucher");
    voucher = { id, voucher_template_id: template.id, gpid: item.gpid, source_type: "LOYALTY_REDEMPTION", source_id: item.id, source_unit: 1, voucher_code: `DEMO-ONLY-${item.gpid}-${id}`, status: "AVAILABLE", issued_at: state.meta.as_of, valid_to: addDays(state.meta.as_of, template.valid_days), benefit_snapshot: { voucher_name: template.voucher_name, voucher_type: template.voucher_type, face_value: template.face_value, benefit_quantity: template.benefit_quantity, image: template.image } };
    rows("customer_voucher").push(voucher);
  }
  item.status = "COMPLETED";
  item.completed_at = state.meta.as_of;
  item.voucher_ids = [voucher.id];
  return item;
}

function distribute(payload) {
  const previous = rows("voucher_distribution_batch").find((row) => payload.idempotency_key && row.idempotency_key === payload.idempotency_key);
  if (previous) return previous;
  const template = find("voucher_template", payload.voucher_template_id);
  if (!template || template.status !== "ACTIVE" || template.distribution_mode !== "DIRECT") throw new Error("Template harus DIRECT dan aktif.");
  const recipients = Array.isArray(payload.recipients) ? payload.recipients : [];
  if (!recipients.length) throw new Error("Penerima wajib diisi.");
  const requested = recipients.reduce((sum, row) => sum + Number(row.quantity || 1), 0);
  const issued = rows("customer_voucher").filter((row) => same(row.voucher_template_id, template.id));
  if (template.stock_mode !== "UNLIMITED" && issued.length + requested > Number(template.quota || 0)) throw new Error("Kuota tidak cukup.");
  const batchId = nextId("voucher_distribution_batch");
  const results = [];
  for (const recipient of recipients) {
    if (!find("group_parent", recipient.gpid)) throw new Error(`GP ${recipient.gpid} tidak ditemukan.`);
    for (let unit = 1; unit <= Number(recipient.quantity || 1); unit += 1) {
      const id = nextId("customer_voucher");
      rows("customer_voucher").push({ id, voucher_template_id: template.id, gpid: recipient.gpid, source_type: "DIRECT_DISTRIBUTION", source_id: batchId, source_unit: unit, voucher_code: `DEMO-DIRECT-${batchId}-${id}`, status: "AVAILABLE", issued_at: state.meta.as_of, valid_to: addDays(state.meta.as_of, template.valid_days), benefit_snapshot: { voucher_name: template.voucher_name, voucher_type: template.voucher_type, face_value: template.face_value } });
      results.push({ gpid: recipient.gpid, quantity: 1, voucher_id: id });
    }
  }
  const batch = { id: batchId, voucher_template_id: template.id, status: "COMPLETED", total_recipients: recipients.length, success_count: recipients.length, failed_count: 0, reason: payload.reason, recipients: results, idempotency_key: payload.idempotency_key, created_at: state.meta.as_of };
  rows("voucher_distribution_batch").push(batch);
  return batch;
}

function voucherAction(action, payload) {
  const vouchers = rows("customer_voucher");
  const voucher = payload.voucher_code ? vouchers.find((row) => row.voucher_code === payload.voucher_code) : vouchers.find((row) => same(row.id, payload.customer_voucher_id));
  if (!voucher) throw new Error("Voucher tidak ditemukan.");
  if (action === "validate") {
    if (voucher.status !== "AVAILABLE") throw new Error(`Voucher berstatus ${voucher.status}.`);
    return enrich("customer_voucher", voucher);
  }
  const usages = rows("voucher_usage");
  if (action === "reserve") {
    const prior = usages.find((row) => payload.idempotency_key && row.idempotency_key === payload.idempotency_key);
    if (prior) return prior;
    if (voucher.status !== "AVAILABLE") throw new Error("Voucher tidak tersedia.");
    const id = nextId("voucher_usage");
    const usage = { id, customer_voucher_id: voucher.id, bcid: payload.bcid || state.meta.default_bcid, branch_id: payload.branch_id, source_doc_type: payload.source_doc_type, source_doc_id: payload.source_doc_id, status: "RESERVED", reserved_at: state.meta.as_of, reservation_id: `DEMO-RSV-${id}`, idempotency_key: payload.idempotency_key };
    usages.push(usage);
    voucher.status = "RESERVED";
    return usage;
  }
  const usage = usages.find((row) => same(row.id, payload.id) || same(row.customer_voucher_id, voucher.id));
  if (!usage || usage.status !== "RESERVED") throw new Error("Reservasi aktif tidak ditemukan.");
  if (action === "finalize") {
    usage.status = "COMPLETED";
    usage.finalized_at = state.meta.as_of;
    usage.evidence_ref = payload.evidence_ref || usage.source_doc_id;
    voucher.status = "USED";
  } else {
    usage.status = "RELEASED";
    usage.release_reason = payload.reason;
    voucher.status = "AVAILABLE";
  }
  return usage;
}

const server = createServer(async (request, response) => {
  if (request.method === "OPTIONS") return send(response, 204, null);
  const url = new URL(request.url || "/", `http://${request.headers.host}`);
  const parts = url.pathname.split("/").filter(Boolean);
  try {
    if (url.pathname === "/health") return send(response, 200, { status: "ok", schema_version: state.meta.schema_version });
    if (url.pathname === "/demo/meta") return send(response, 200, state.meta);
    if (url.pathname === "/demo/reset" && request.method === "POST") {
      if (process.env.NODE_ENV === "production") return fail(response, 403, "Reset hanya tersedia di development.");
      if (process.env.REWARDS_MOCK_RESET_KEY && request.headers["x-demo-reset-key"] !== process.env.REWARDS_MOCK_RESET_KEY) return fail(response, 403, "Reset key tidak valid.");
      state = structuredClone(seed);
      return send(response, 200, { reset: true });
    }
    if (parts[0] !== "api" || parts[1] !== "resource" || !parts[2]) return fail(response, 404, "Endpoint tidak ditemukan.");
    const resource = parts[2];
    if (parts[3] === "method" && parts[4] && request.method === "POST") {
      const payload = await readBody(request);
      const action = parts[4];
      let result;
      if (resource === "loyalty_redemption" && ["approve", "reject"].includes(action)) result = redemption(action, payload);
      else if (resource === "voucher_distribution_batch" && action === "distribute") result = distribute(payload);
      else if (resource === "voucher_usage" && ["validate", "reserve", "finalize", "release"].includes(action)) result = voucherAction(action, payload);
      else {
        const item = find(resource, payload.id);
        if (!item) throw new Error("Data tidak ditemukan.");
        const transitions = { activate: "ACTIVE", deactivate: "INACTIVE", approve: "APPROVED", reject: "REJECTED", process: "PROCESSING", fulfill: "FULFILLED", finalize: "APPLIED", release: "RELEASED", reverse: "REVERSED", revoke: "REVOKED" };
        if (!transitions[action]) throw new Error(`Action ${action} belum didukung.`);
        item.status = transitions[action];
        if (resource === "program_award") item.fulfillment_status = transitions[action];
        result = item;
      }
      return send(response, 200, { data: result, message: "Action demo berhasil" });
    }
    const id = parts[3];
    if (request.method === "GET" && id) {
      const item = find(resource, id);
      return item ? send(response, 200, enrich(resource, item)) : fail(response, 404, "Data tidak ditemukan.");
    }
    if (request.method === "GET") {
      const page = Math.max(1, Number(url.searchParams.get("page") || 1));
      const perPage = Math.min(100, Math.max(1, Number(url.searchParams.get("perPage") || 25)));
      const search = (url.searchParams.get("search") || "").toLowerCase();
      const status = url.searchParams.get("status") || "";
      const scopedGpid = request.headers["x-demo-gpid"];
      let result = rows(resource).map((row) => enrich(resource, row));
      if (scopedGpid && ["customer_voucher", "loyalty_redemption", "loyalty_point_ledger"].includes(resource)) result = result.filter((row) => same(row.gpid, scopedGpid));
      if (search) result = result.filter((row) => JSON.stringify(row).toLowerCase().includes(search));
      if (status) result = result.filter((row) => row.status === status);
      result.sort((a, b) => Number(b.id || 0) - Number(a.id || 0));
      return send(response, 200, { rows: result.slice((page - 1) * perPage, page * perPage), total: result.length, page, perPage });
    }
    if (request.method === "POST" && !id) {
      const payload = await readBody(request);
      const item = { ...payload, id: nextId(resource), status: payload.status || "DRAFT" };
      if (!state[resource]) state[resource] = [];
      state[resource].push(item);
      return send(response, 201, { data: item, message: "Draft demo dibuat" });
    }
    if (request.method === "PUT" && id) {
      const item = find(resource, id);
      if (!item) return fail(response, 404, "Data tidak ditemukan.");
      if (item.status && item.status !== "DRAFT") return fail(response, 409, "Hanya draft dapat diedit.");
      Object.assign(item, await readBody(request), { id: item.id });
      return send(response, 200, { data: item, message: "Draft demo diperbarui" });
    }
    if (request.method === "DELETE" && id) {
      const index = rows(resource).findIndex((row) => same(row.id, id));
      if (index < 0) return fail(response, 404, "Data tidak ditemukan.");
      if (rows(resource)[index].status !== "DRAFT") return fail(response, 409, "Hanya draft dapat dihapus.");
      const [item] = rows(resource).splice(index, 1);
      return send(response, 200, { data: item, message: "Draft demo dihapus" });
    }
    return fail(response, 405, "Method tidak didukung.");
  } catch (error) {
    return fail(response, 409, error instanceof Error ? error.message : "Mock API gagal.");
  }
});

server.listen(port, "0.0.0.0", () => {
  process.stdout.write(`Rewards shared mock API listening on http://0.0.0.0:${port}\n`);
});


"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  FaArrowLeft,
  FaCheckCircle,
  FaDownload,
  FaEnvelope,
  FaEye,
  FaExternalLinkAlt,
  FaFileAlt,
  FaMapMarkerAlt,
  FaPaperclip,
  FaPhone,
  FaPlus,
  FaRedo,
  FaSearch,
  FaTimes,
  FaTrash,
  FaUser,
  FaUsers,
} from "react-icons/fa";
import { BiCheckDouble } from "react-icons/bi";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import Pagination from "@/components/ui/Pagination";
import ZoomableImage from "@/components/ui/ZoomableImage";
import { useAuth } from "@/contexts/AuthContext";
import {
  closeFeedback,
  downloadFeedbackAttachment,
  getCustomerMembershipTree,
  getCustomerServiceUser,
  getFeedback,
  listAllMessages,
  listCategories,
  listFeedback,
  markFeedbackReplied,
  markCustomerMessagesRead,
  replyFeedback,
  saveCategory,
} from "@/services/customerService";
import type {
  Feedback,
  FeedbackCategory,
  FeedbackMessage,
  FeedbackStatus,
  FeedbackType,
  CustomerMembershipNode,
  CustomerMembershipTree,
  CustomerServiceUser,
  UserLink,
} from "@/types/customerService";

const PAGE_SIZE = 20;
const MAX_REPLY_ATTACHMENT_SIZE = 10 * 1024 * 1024;
const REPLY_ATTACHMENT_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
];
const statusStyle: Record<FeedbackStatus, string> = {
  Menunggu: "bg-amber-100 text-amber-800",
  Dibalas: "bg-blue-100 text-blue-800",
  Selesai: "bg-emerald-100 text-emerald-800",
};

function userName(value: UserLink | null | undefined, expanded?: string) {
  if (expanded) return expanded;
  if (value && typeof value === "object")
    return value.full_name || value.name || String(value.id ?? "Pengguna");
  return value == null ? "Pengguna" : String(value);
}
function userId(value: UserLink | null | undefined) {
  return value && typeof value === "object"
    ? String(value.id ?? value.name ?? "")
    : String(value ?? "");
}
function categoryName(value: Feedback["category"], expanded?: string) {
  if (expanded) return expanded;
  if (value && typeof value === "object")
    return (
      value.feedback_category_name || value.name || String(value.id ?? "-")
    );
  return value == null ? "-" : String(value);
}
function dateTime(value?: string | null) {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : new Intl.DateTimeFormat("id-ID", {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(date);
}

function isMessageRead(value: FeedbackMessage["is_read"]) {
  return value === true || value === 1 || String(value) === "1";
}
function errorText(error: unknown) {
  return error instanceof Error ? error.message : "Terjadi kesalahan";
}

export default function CustomerServicePage() {
  const { token, hasPermission } = useAuth();
  const canReply = hasPermission("feedback_message.create");
  const canMarkRead = hasPermission("feedback_message.update");
  const canClose = hasPermission("feedback.update");
  const canCreateCategory = hasPermission("feedback_category.create");
  const canEditCategory = hasPermission("feedback_category.update");
  const [tab, setTab] = useState<"reports" | "categories">("reports");
  const [rows, setRows] = useState<Feedback[]>([]);
  const [categories, setCategories] = useState<FeedbackCategory[]>([]);
  const [selected, setSelected] = useState<Feedback | null>(null);
  const [messages, setMessages] = useState<FeedbackMessage[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState<Record<string, number> | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState("");
  const [searchField, setSearchField] = useState<"name" | "description">(
    "name",
  );
  const [type, setType] = useState<FeedbackType | "">("");
  const [status, setStatus] = useState<FeedbackStatus | "">("");
  const [category, setCategory] = useState("");
  const [draft, setDraft] = useState("");
  const [draftAttachment, setDraftAttachment] = useState<File | null>(null);
  const [draftAttachmentUrl, setDraftAttachmentUrl] = useState<string | null>(
    null,
  );
  const [sending, setSending] = useState(false);
  const [closeOpen, setCloseOpen] = useState(false);
  const [closing, setClosing] = useState(false);
  const [categoryForm, setCategoryForm] = useState<FeedbackCategory | null>(
    null,
  );
  const [attachmentPreview, setAttachmentPreview] = useState<{
    url: string;
    mimeType: string;
    fileName: string;
    source: string;
  } | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [customer, setCustomer] = useState<CustomerServiceUser | null>(null);
  const [membershipTree, setMembershipTree] =
    useState<CustomerMembershipTree | null>(null);
  const [customerLoading, setCustomerLoading] = useState(false);
  const [customerContextError, setCustomerContextError] = useState<
    string | null
  >(null);
  const conversationRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const customerRequestRef = useRef(0);

  useEffect(() => {
    return () => {
      if (attachmentPreview?.url) URL.revokeObjectURL(attachmentPreview.url);
    };
  }, [attachmentPreview]);

  useEffect(() => {
    return () => {
      if (draftAttachmentUrl) URL.revokeObjectURL(draftAttachmentUrl);
    };
  }, [draftAttachmentUrl]);

  const loadCustomerContext = useCallback(
    async (value: UserLink | null | undefined) => {
      if (!token) return;
      const requestId = ++customerRequestRef.current;
      const id = userId(value);
      setCustomer(null);
      setMembershipTree(null);
      setCustomerContextError(null);
      if (!id) {
        setCustomerLoading(false);
        return;
      }
      setCustomerLoading(true);
      const [userResult, membershipResult] = await Promise.allSettled([
        getCustomerServiceUser(token, id),
        getCustomerMembershipTree(token, id),
      ]);
      if (requestId !== customerRequestRef.current) return;
      if (userResult.status === "fulfilled") setCustomer(userResult.value);
      if (membershipResult.status === "fulfilled")
        setMembershipTree(membershipResult.value);
      const failures = [userResult, membershipResult].filter(
        (result) => result.status === "rejected",
      );
      if (failures.length === 2) {
        setCustomerContextError("Detail user dan Member Of gagal dimuat.");
      } else if (failures.length === 1) {
        setCustomerContextError(
          userResult.status === "rejected"
            ? "Sebagian detail user tidak dapat dimuat."
            : "Data Member Of tidak dapat dimuat.",
        );
      }
      setCustomerLoading(false);
    },
    [token],
  );

  const loadCategories = useCallback(async () => {
    if (!token) return;
    const result = await listCategories(token);
    setCategories(result.rows);
  }, [token]);

  const loadReports = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const result = await listFeedback(token, {
        page,
        perPage: PAGE_SIZE,
        search: query,
        searchField,
        type,
        status,
        category,
      });
      setRows(result.rows);
      setTotal(result.total);
    } catch (err) {
      setError(errorText(err));
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [token, page, query, searchField, type, status, category]);

  const loadStats = useCallback(async () => {
    if (!token) return;
    try {
      const [all, waiting, replied, done] = await Promise.all([
        listFeedback(token, { page: 1, perPage: 1 }),
        listFeedback(token, { page: 1, perPage: 1, status: "Menunggu" }),
        listFeedback(token, { page: 1, perPage: 1, status: "Dibalas" }),
        listFeedback(token, { page: 1, perPage: 1, status: "Selesai" }),
      ]);
      if (![all, waiting, replied, done].every((result) => result.totalKnown)) {
        setStats(null);
        return;
      }
      setStats({
        Total: all.total,
        Menunggu: waiting.total,
        Dibalas: replied.total,
        Selesai: done.total,
      });
    } catch {
      setStats(null);
    }
  }, [token]);

  useEffect(() => {
    void loadCategories().catch((err) => setError(errorText(err)));
  }, [loadCategories]);
  useEffect(() => {
    void loadReports();
  }, [loadReports]);
  useEffect(() => {
    void loadStats();
  }, [loadStats]);

  const openReport = useCallback(
    async (report: Feedback) => {
      if (!token) return;
      setSelected(report);
      setDraft("");
      setDraftAttachment(null);
      setDraftAttachmentUrl(null);
      setDetailLoading(true);
      setError(null);
      void loadCustomerContext(report.created_by);
      try {
        let feedbackId = report.id;
        let detail = report;
        if (feedbackId === undefined) {
          detail = await getFeedback(token, report.name);
          feedbackId = detail.id;
        }
        if (feedbackId === undefined)
          throw new Error("ID feedback tidak tersedia pada response API.");
        const messagePage = await listAllMessages(token, feedbackId);
        setMessages(messagePage.rows);
        if (detail === report) {
          try {
            detail = await getFeedback(token, report.name);
          } catch (err) {
            setNotice(
              `Percakapan berhasil dimuat, tetapi detail laporan gagal diperbarui: ${errorText(err)}`,
            );
          }
        }
        setSelected({ ...detail, id: feedbackId });
        if (userId(detail.created_by) !== userId(report.created_by)) {
          void loadCustomerContext(detail.created_by);
        }
        const unread = messagePage.rows.filter(
          (item) =>
            item.sender_type === "Customer" && !isMessageRead(item.is_read),
        );
        if (unread.length && canMarkRead) {
          try {
            await markCustomerMessagesRead(token, unread);
            const refreshed = await listAllMessages(token, feedbackId);
            setMessages(refreshed.rows);
          } catch (err) {
            setNotice(
              `Pesan terbuka, tetapi status baca gagal diperbarui: ${errorText(err)}`,
            );
          }
        }
        requestAnimationFrame(() =>
          conversationRef.current?.scrollTo({
            top: conversationRef.current.scrollHeight,
          }),
        );
      } catch (err) {
        setError(errorText(err));
      } finally {
        setDetailLoading(false);
      }
    },
    [token, canMarkRead, loadCustomerContext],
  );

  async function sendReply() {
    if (
      !token ||
      !selected ||
      (!draft.trim() && !draftAttachment) ||
      sending
    )
      return;
    if (selected.id === undefined) {
      setError(
        "ID feedback tidak tersedia. Muat ulang laporan sebelum membalas.",
      );
      return;
    }
    const value = draft.trim();
    setSending(true);
    setError(null);
    setNotice(null);
    try {
      await replyFeedback(token, selected.id, value, draftAttachment);
      const messagePage = await listAllMessages(token, selected.id);
      setDraft("");
      setDraftAttachment(null);
      setDraftAttachmentUrl(null);
      setMessages(messagePage.rows);
      let statusUpdateError: string | null = null;
      if (selected.status_feedback === "Menunggu") {
        try {
          await markFeedbackReplied(token, selected.id);
          setSelected((current) =>
            current ? { ...current, status_feedback: "Dibalas" } : current,
          );
        } catch (err) {
          statusUpdateError = errorText(err);
        }
      }
      try {
        const detail = await getFeedback(token, selected.name);
        setSelected({ ...detail, id: selected.id });
        if (statusUpdateError) {
          setNotice(
            `Balasan berhasil dikirim, tetapi status feedback gagal diperbarui: ${statusUpdateError}`,
          );
        } else if (
          detail.status_feedback !== "Dibalas" ||
          !detail.last_reply_at ||
          !detail.last_reply_by
        ) {
          setNotice(
            "Balasan berhasil dikirim, tetapi status atau metadata balasan belum diperbarui backend.",
          );
        } else {
          setNotice("Balasan berhasil dikirim.");
        }
      } catch (err) {
        setNotice(
          statusUpdateError
            ? `Balasan berhasil dikirim, tetapi status feedback gagal diperbarui: ${statusUpdateError}`
            : `Balasan berhasil dikirim dan ditampilkan, tetapi detail laporan gagal diperbarui: ${errorText(err)}`,
        );
      }
      await Promise.all([loadReports(), loadStats()]);
      requestAnimationFrame(() =>
        conversationRef.current?.scrollTo({
          top: conversationRef.current.scrollHeight,
          behavior: "smooth",
        }),
      );
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSending(false);
    }
  }

  function selectDraftAttachment(file?: File) {
    if (!file) return;
    if (!REPLY_ATTACHMENT_TYPES.includes(file.type)) {
      setError("Format lampiran harus JPG, PNG, WebP, atau PDF.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    if (file.size > MAX_REPLY_ATTACHMENT_SIZE) {
      setError("Ukuran lampiran maksimal 10 MB.");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    setError(null);
    setDraftAttachment(file);
    setDraftAttachmentUrl(
      file.type.startsWith("image/") ? URL.createObjectURL(file) : null,
    );
  }

  function removeDraftAttachment() {
    setDraftAttachment(null);
    setDraftAttachmentUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function confirmClose() {
    if (!token || !selected || closing) return;
    setClosing(true);
    setError(null);
    try {
      await closeFeedback(token, selected.name);
      const detail = await getFeedback(token, selected.name);
      if (
        detail.status_feedback !== "Selesai" ||
        !detail.closed_at ||
        !detail.closed_by
      )
        throw new Error(
          "Status berubah, tetapi backend belum mengisi closed_at/closed_by. Hook close perlu dilengkapi.",
        );
      setSelected(detail);
      setCloseOpen(false);
      setNotice("Laporan berhasil diselesaikan.");
      await Promise.all([loadReports(), loadStats()]);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setClosing(false);
    }
  }

  function attachmentFileName(attachment: string, fallback: string) {
    const path = attachment.split("?")[0];
    return path.split("/").pop() || fallback;
  }

  async function resolveAttachmentMimeType(
    blob: Blob,
    attachment: string,
  ): Promise<string> {
    const responseType = blob.type.toLowerCase();
    if (responseType && responseType !== "application/octet-stream") {
      return responseType;
    }

    const normalizedPath = attachment.split("?")[0].toLowerCase();
    if (/\.pdf$/.test(normalizedPath)) return "application/pdf";
    if (/\.png$/.test(normalizedPath)) return "image/png";
    if (/\.jpe?g$/.test(normalizedPath)) return "image/jpeg";
    if (/\.gif$/.test(normalizedPath)) return "image/gif";
    if (/\.webp$/.test(normalizedPath)) return "image/webp";

    const bytes = new Uint8Array(await blob.slice(0, 16).arrayBuffer());
    if (
      bytes[0] === 0x25 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x44 &&
      bytes[3] === 0x46
    ) {
      return "application/pdf";
    }
    if (
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47
    ) {
      return "image/png";
    }
    if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
      return "image/jpeg";
    }
    if (
      bytes[0] === 0x47 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x38
    ) {
      return "image/gif";
    }
    if (
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50
    ) {
      return "image/webp";
    }
    return responseType || "application/octet-stream";
  }

  async function downloadAttachment(attachment: string, fallback: string) {
    if (!token) return;
    try {
      const blob = await downloadFeedbackAttachment(token, attachment);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = attachmentFileName(attachment, fallback);
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(errorText(err));
    }
  }

  async function previewAttachment(attachment: string, fallback: string) {
    if (!token || previewLoading) return;
    setPreviewLoading(true);
    setError(null);
    try {
      const blob = await downloadFeedbackAttachment(token, attachment);
      const mimeType = await resolveAttachmentMimeType(blob, attachment);
      const previewBlob =
        blob.type === mimeType ? blob : blob.slice(0, blob.size, mimeType);
      setAttachmentPreview({
        url: URL.createObjectURL(previewBlob),
        mimeType,
        fileName: attachmentFileName(attachment, fallback),
        source: attachment,
      });
    } catch (err) {
      setError(errorText(err));
    } finally {
      setPreviewLoading(false);
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const visibleMessages = selected
    ? messages.filter((item, index) => {
        if (index !== 0 || item.sender_type !== "Customer") return true;
        const sameBody = item.message.trim() === selected.description.trim();
        const sameSender =
          userId(item.created_by) === userId(selected.created_by);
        const timeDelta = Math.abs(
          new Date(item.created_at).getTime() -
            new Date(selected.created_at).getTime(),
        );
        return !(
          sameBody &&
          sameSender &&
          Number.isFinite(timeDelta) &&
          timeDelta < 5000
        );
      })
    : messages;
  return (
    <div className="mx-auto max-w-[1500px] space-y-5">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Customer Service</h1>
          <p className="text-sm text-gray-500">
            Kelola laporan dan percakapan customer.
          </p>
        </div>
        <div className="flex rounded-xl bg-gray-100 p-1">
          <button
            onClick={() => setTab("reports")}
            className={`rounded-lg px-4 py-2 text-sm font-semibold ${tab === "reports" ? "bg-white text-red-600 shadow" : "text-gray-600"}`}
          >
            Daftar Laporan
          </button>
          <button
            onClick={() => setTab("categories")}
            className={`rounded-lg px-4 py-2 text-sm font-semibold ${tab === "categories" ? "bg-white text-red-600 shadow" : "text-gray-600"}`}
          >
            Kategori Laporan
          </button>
        </div>
      </header>
      {(error || notice) && (
        <div
          className={`flex items-start justify-between rounded-xl border p-3 text-sm ${error ? "border-red-200 bg-red-50 text-red-700" : "border-emerald-200 bg-emerald-50 text-emerald-700"}`}
        >
          <span>{error || notice}</span>
          <button
            onClick={() => {
              setError(null);
              setNotice(null);
            }}
          >
            <FaTimes />
          </button>
        </div>
      )}

      {tab === "categories" ? (
        <CategoryManager
          categories={categories}
          canEdit={canEditCategory}
          onEdit={setCategoryForm}
        />
      ) : (
        <>
          {/* <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {["Total", "Menunggu", "Dibalas", "Selesai"].map((key) => (
              <div
                key={key}
                className="rounded-2xl border border-gray-100 bg-white p-4 shadow-sm"
              >
                <div className="text-sm text-gray-500">
                  {key === "Total" ? "Total Laporan" : key}
                </div>
                <div className="mt-1 text-2xl font-bold text-gray-900">
                  {stats ? stats[key] : "—"}
                </div>
              </div>
            ))}
          </div> */}
          <div className="flex flex-wrap gap-2 rounded-2xl border border-gray-100 bg-white p-3 shadow-sm">
            <form
              className="flex min-w-[280px] flex-1"
              onSubmit={(e) => {
                e.preventDefault();
                setPage(1);
                setQuery(search);
              }}
            >
              <select
                value={searchField}
                onChange={(e) => {
                  setSearchField(e.target.value as "name" | "description");
                  setQuery("");
                  setSearch("");
                }}
                className="rounded-l-xl border border-r-0 border-gray-200 bg-gray-50 px-2 text-xs"
              >
                <option value="name">Nomor</option>
                <option value="description">Deskripsi</option>
              </select>
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  searchField === "name"
                    ? "Cari nomor laporan"
                    : "Cari isi laporan"
                }
                className="w-full border border-gray-200 px-3 py-2 text-sm outline-none focus:border-red-400"
              />
              <button className="rounded-r-xl bg-red-500 px-4 text-white">
                <FaSearch />
              </button>
            </form>
            <select
              value={type}
              onChange={(e) => {
                setType(e.target.value as FeedbackType | "");
                setCategory("");
                setPage(1);
              }}
              className="rounded-xl border border-gray-200 px-3 py-2 text-sm"
            >
              <option value="">Semua tipe</option>
              <option>All</option>
              <option>Masukan</option>
              <option>Kendala</option>
            </select>
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as FeedbackStatus | "");
                setPage(1);
              }}
              className="rounded-xl border border-gray-200 px-3 py-2 text-sm"
            >
              <option value="">Semua status</option>
              <option>Menunggu</option>
              <option>Dibalas</option>
              <option>Selesai</option>
            </select>
            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-gray-200 px-3 py-2 text-sm"
            >
              <option value="">Semua kategori</option>
              {categories
                .filter((item) => !type || !item.type || item.type === type)
                .map((item) => (
                  <option
                    key={String(item.id ?? item.name)}
                    value={item.id === undefined ? "" : String(item.id)}
                    disabled={item.id === undefined}
                  >
                    {item.feedback_category_name}
                    {item.disabled ? " (nonaktif)" : ""}
                  </option>
                ))}
            </select>
            <button
              onClick={() => {
                void loadReports();
                void loadStats();
                if (selected) void openReport(selected);
              }}
              className="rounded-xl border border-gray-200 p-3 text-gray-600"
              title="Refresh"
            >
              <FaRedo />
            </button>
          </div>
          <div className="grid min-h-[620px] overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm lg:grid-cols-[320px_minmax(0,1fr)] xl:grid-cols-[320px_minmax(0,1fr)_320px]">
            <aside
              className={`${selected ? "hidden lg:block" : "block"} border-r border-gray-100`}
            >
              {loading ? (
                <State text="Memuat laporan..." />
              ) : rows.length === 0 ? (
                <State text="Tidak ada laporan." />
              ) : (
                <div className="divide-y divide-gray-100">
                  {rows.map((item) => (
                    <button
                      key={item.name}
                      onClick={() => void openReport(item)}
                      className={`w-full p-4 text-left hover:bg-red-50 ${selected?.name === item.name ? "bg-red-50" : ""}`}
                    >
                      <div className="flex justify-between gap-2">
                        <span className="truncate text-sm font-bold text-gray-900">
                          {item.name}
                        </span>
                        <span
                          className={`shrink-0 rounded-full px-2 py-1 text-[11px] font-semibold ${statusStyle[item.status_feedback]}`}
                        >
                          {item.status_feedback}
                        </span>
                      </div>
                      <div className="mt-1 text-sm font-medium text-gray-700">
                        {userName(
                          item.created_by,
                          item["created_by.full_name"],
                        )}
                      </div>
                      <div className="mt-1 line-clamp-2 text-xs text-gray-500">
                        {item.description}
                      </div>
                      <div className="mt-2 flex justify-between text-[11px] text-gray-400">
                        <span>
                          {item.type} ·{" "}
                          {categoryName(
                            item.category,
                            item["category.feedback_category_name"],
                          )}
                        </span>
                        <span>
                          {dateTime(item.last_reply_at || item.created_at)}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              )}
              {total > 0 && (
                <div className="border-t px-3">
                  <Pagination
                    currentPage={page}
                    totalPages={totalPages}
                    totalItems={total}
                    itemsPerPage={PAGE_SIZE}
                    showQuickJump={false}
                    onPageChange={setPage}
                  />
                </div>
              )}
            </aside>
            <section
              className={`${selected ? "flex" : "hidden lg:flex"} min-w-0 flex-col`}
            >
              {!selected ? (
                <State text="Pilih laporan untuk membuka percakapan." />
              ) : (
                <>
                  <div className="border-b border-gray-100 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-start gap-3">
                        <button
                          onClick={() => setSelected(null)}
                          className="mt-1 lg:hidden"
                        >
                          <FaArrowLeft />
                        </button>
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="font-bold text-gray-900">
                              {selected.name}
                            </h2>
                            <span
                              className={`rounded-full px-2 py-1 text-xs font-semibold ${statusStyle[selected.status_feedback]}`}
                            >
                              {selected.status_feedback}
                            </span>
                          </div>
                          <div className="text-sm text-gray-600">
                            {userName(
                              selected.created_by,
                              selected["created_by.full_name"],
                            )}{" "}
                            · {selected.type} ·{" "}
                            {categoryName(
                              selected.category,
                              selected["category.feedback_category_name"],
                            )}
                          </div>
                          <div className="text-xs text-gray-400">
                            Dibuat {dateTime(selected.created_at)}
                          </div>
                        </div>
                      </div>
                      {selected.status_feedback !== "Selesai" && canClose && (
                        <button
                          onClick={() => setCloseOpen(true)}
                          className="shrink-0 rounded-xl border border-emerald-200 px-3 py-2 text-sm font-semibold text-emerald-700"
                        >
                          <FaCheckCircle className="mr-2 inline" />
                          Selesaikan
                        </button>
                      )}
                    </div>
                    {selected.file_attachment && (
                      <div className="mt-3 flex flex-wrap gap-3 text-sm font-semibold text-blue-600">
                        <button
                          onClick={() =>
                            void previewAttachment(
                              selected.file_attachment!,
                              `lampiran-${selected.name}`,
                            )
                          }
                          disabled={previewLoading}
                        >
                          <FaEye className="mr-2 inline" />
                          {previewLoading
                            ? "Memuat preview..."
                            : "Preview lampiran awal"}
                        </button>
                        <button
                          onClick={() =>
                            void downloadAttachment(
                              selected.file_attachment!,
                              `lampiran-${selected.name}`,
                            )
                          }
                        >
                          <FaDownload className="mr-2 inline" />
                          Download
                        </button>
                      </div>
                    )}
                  </div>
                  <div
                    ref={conversationRef}
                    className="flex-1 space-y-3 overflow-y-auto bg-gray-50 p-4"
                  >
                    {detailLoading ? (
                      <State text="Memuat percakapan..." />
                    ) : (
                      <>
                        <Bubble
                          side="Customer"
                          name={userName(
                            selected.created_by,
                            selected["created_by.full_name"],
                          )}
                          message={selected.description}
                          time={selected.created_at}
                        />
                        {visibleMessages.map((item) => (
                          <Bubble
                            key={String(item.id ?? item.name)}
                            side={item.sender_type}
                            name={userName(
                              item.created_by,
                              item["created_by.full_name"],
                            )}
                            message={item.message}
                            time={item.created_at}
                            read={isMessageRead(item.is_read)}
                            attachment={item.feedback_message_attachment}
                            onPreviewAttachment={previewAttachment}
                            onDownloadAttachment={downloadAttachment}
                          />
                        ))}
                      </>
                    )}
                  </div>
                  <div className="border-t border-gray-100 p-4">
                    {selected.status_feedback === "Selesai" ? (
                      <div className="rounded-xl bg-gray-100 p-3 text-center text-sm text-gray-600">
                        Laporan selesai dan tidak dapat dibalas.
                        {selected.closed_at &&
                          ` Diselesaikan ${dateTime(selected.closed_at)} oleh ${userName(selected.closed_by, selected["closed_by.full_name"])}.`}
                      </div>
                    ) : !canReply ? (
                      <div className="rounded-xl bg-amber-50 p-3 text-center text-sm text-amber-700">
                        Anda tidak memiliki permission untuk membalas laporan.
                      </div>
                    ) : (
                      <div className="rounded-2xl border border-gray-200 bg-white focus-within:border-red-300 focus-within:ring-2 focus-within:ring-red-100">
                        {draftAttachment && (
                          <div className="flex items-center gap-3 border-b border-gray-100 p-3">
                            {draftAttachmentUrl ? (
                              <div
                                role="img"
                                aria-label="Preview lampiran"
                                className="h-14 w-14 rounded-lg bg-cover bg-center"
                                style={{
                                  backgroundImage: `url(${draftAttachmentUrl})`,
                                }}
                              />
                            ) : (
                              <div className="flex h-14 w-14 items-center justify-center rounded-lg bg-red-50 text-red-500">
                                <FaFileAlt className="text-xl" />
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-semibold text-gray-800">
                                {draftAttachment.name}
                              </p>
                              <p className="text-xs text-gray-400">
                                {formatFileSize(draftAttachment.size)}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={removeDraftAttachment}
                              className="rounded-lg p-2 text-gray-400 hover:bg-red-50 hover:text-red-500"
                              aria-label="Hapus lampiran"
                            >
                              <FaTrash />
                            </button>
                          </div>
                        )}
                        <textarea
                          value={draft}
                          onChange={(e) => setDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && !e.shiftKey) {
                              e.preventDefault();
                              void sendReply();
                            }
                          }}
                          rows={2}
                          placeholder="Tulis balasan sebagai Admin..."
                          className="min-h-[64px] w-full resize-none rounded-t-2xl border-0 p-3 text-sm outline-none"
                        />
                        <div className="flex items-center justify-between gap-3 px-3 pb-3">
                          <div>
                            <input
                              ref={fileInputRef}
                              type="file"
                              accept="image/jpeg,image/png,image/webp,application/pdf"
                              onChange={(event) =>
                                selectDraftAttachment(event.target.files?.[0])
                              }
                              className="hidden"
                            />
                            <button
                              type="button"
                              disabled={sending}
                              onClick={() => fileInputRef.current?.click()}
                              className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-gray-500 hover:bg-gray-100 hover:text-red-500 disabled:opacity-50"
                              title="Lampirkan JPG, PNG, WebP, atau PDF (maks. 10 MB)"
                            >
                              <FaPaperclip />
                              <span className="hidden sm:inline">Lampiran</span>
                            </button>
                          </div>
                          <button
                            disabled={
                              sending || (!draft.trim() && !draftAttachment)
                            }
                            onClick={() => void sendReply()}
                            className="rounded-xl bg-red-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-red-600 disabled:opacity-50"
                          >
                            {sending ? "Mengirim..." : "Kirim"}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}
            </section>
            {selected && (
              <aside className="hidden overflow-y-auto border-l border-gray-100 bg-white xl:block">
                <UserContextPanel
                  fallbackName={userName(
                    selected.created_by,
                    selected["created_by.full_name"],
                  )}
                  fallbackId={userId(selected.created_by)}
                  customer={customer}
                  membershipTree={membershipTree}
                  loading={customerLoading}
                  error={customerContextError}
                />
              </aside>
            )}
          </div>
        </>
      )}
      {attachmentPreview && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-black/60 p-4">
          <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
            <div className="flex items-center justify-between gap-4 border-b p-4">
              <div className="min-w-0">
                <h2 className="font-bold text-gray-900">Preview lampiran</h2>
                <p className="truncate text-sm text-gray-500">
                  {attachmentPreview.fileName}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() =>
                    void downloadAttachment(
                      attachmentPreview.source,
                      attachmentPreview.fileName,
                    )
                  }
                  className="rounded-xl border border-blue-200 px-4 py-2 text-sm font-semibold text-blue-600"
                >
                  <FaDownload className="mr-2 inline" />
                  Download
                </button>
                <button
                  onClick={() => setAttachmentPreview(null)}
                  className="rounded-xl p-3 text-gray-500 hover:bg-gray-100"
                  aria-label="Tutup preview"
                >
                  <FaTimes />
                </button>
              </div>
            </div>
            <div className="min-h-0 flex-1 bg-gray-100 p-3">
              {attachmentPreview.mimeType.startsWith("image/") ? (
                <ZoomableImage
                  key={attachmentPreview.url}
                  src={attachmentPreview.url}
                  alt={attachmentPreview.fileName}
                  className="h-[min(72dvh,calc(92dvh-8rem))] rounded-xl bg-white"
                />
              ) : attachmentPreview.mimeType === "application/pdf" ? (
                <object
                  data={attachmentPreview.url}
                  type={attachmentPreview.mimeType}
                  className="h-[72vh] w-full rounded-xl bg-white"
                >
                  <div className="flex h-full items-center justify-center p-8 text-center text-sm text-gray-600">
                    Browser tidak dapat menampilkan file ini. Gunakan tombol
                    Download.
                  </div>
                </object>
              ) : (
                <div className="flex h-[50vh] items-center justify-center rounded-xl bg-white p-8 text-center text-sm text-gray-600">
                  Format {attachmentPreview.mimeType} tidak memiliki preview
                  browser. File tetap dapat didownload.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      <ConfirmDialog
        open={closeOpen}
        title="Selesaikan laporan?"
        description="Laporan yang selesai menjadi read-only dan tidak dapat dibuka kembali dari ePanel."
        confirmLabel={closing ? "Memproses..." : "Selesaikan"}
        variant="warning"
        onCancel={() => !closing && setCloseOpen(false)}
        onConfirm={() => void confirmClose()}
      />
      {categoryForm && (
        <CategoryModal
          value={categoryForm}
          token={token}
          onClose={() => setCategoryForm(null)}
          onSaved={async () => {
            setCategoryForm(null);
            await loadCategories();
            setNotice("Kategori berhasil disimpan.");
          }}
        />
      )}
      {tab === "categories" && canCreateCategory && (
        <button
          onClick={() =>
            setCategoryForm({
              id: undefined,
              name: "",
              feedback_category_name: "",
              type: "",
              disabled: 0,
              description: "",
            })
          }
          className="fixed bottom-8 right-8 rounded-full bg-red-500 p-4 text-white shadow-xl"
          title="Tambah kategori"
        >
          <FaPlus />
        </button>
      )}
    </div>
  );
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.ceil(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function membershipLabel(value?: string | null) {
  const labels: Record<string, string> = {
    nbid: "National Brand",
    gpid: "Group Parent",
    gcid: "Group Customer",
    bcid: "Branch Customer",
  };
  return value ? labels[value.toLowerCase()] || value.toUpperCase() : "Relasi";
}

function membershipNodeCount(nodes: CustomerMembershipNode[]): number {
  return nodes.reduce(
    (total, node) =>
      total +
      1 +
      membershipNodeCount(Array.isArray(node.children) ? node.children : []),
    0,
  );
}

function UserContextPanel({
  fallbackName,
  fallbackId,
  customer,
  membershipTree,
  loading,
  error,
}: {
  fallbackName: string;
  fallbackId: string;
  customer: CustomerServiceUser | null;
  membershipTree: CustomerMembershipTree | null;
  loading: boolean;
  error: string | null;
}) {
  const name = customer?.full_name || fallbackName;
  const location = [customer?.city, customer?.province, customer?.country]
    .filter(Boolean)
    .join(", ");
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
  const profileId = String(customer?.id ?? fallbackId);
  const membershipItems = membershipTree?.items || [];
  const membershipCount = membershipNodeCount(membershipItems);

  return (
    <div className="divide-y divide-gray-100">
      <div className="p-5 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-red-500 to-orange-400 text-lg font-bold text-white shadow-sm">
          {initials || <FaUser />}
        </div>
        <h3 className="mt-3 font-bold text-gray-900">{name}</h3>
        {customer?.username && (
          <p className="text-xs text-gray-400">@{customer.username}</p>
        )}
        {profileId && (
          <a
            href={`/users?id=${encodeURIComponent(profileId)}`}
            className="mt-3 inline-flex items-center gap-2 rounded-xl border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 hover:border-red-200 hover:bg-red-50 hover:text-red-600"
          >
            Buka User Detail <FaExternalLinkAlt className="text-[10px]" />
          </a>
        )}
      </div>

      <div className="p-5">
        <h4 className="text-sm font-bold text-gray-900">User Detail</h4>
        {loading ? (
          <p className="mt-4 text-sm text-gray-400">Memuat detail user...</p>
        ) : (
          <div className="mt-4 space-y-4 text-sm">
            <DetailLine
              icon={<FaEnvelope />}
              label="Email"
              value={customer?.email}
            />
            <DetailLine
              icon={<FaPhone />}
              label="Telepon"
              value={customer?.phone}
            />
            <DetailLine
              icon={<FaMapMarkerAlt />}
              label="Lokasi"
              value={location || customer?.address}
            />
            <DetailLine
              icon={<FaUser />}
              label="Status"
              value={
                customer?.status === 1
                  ? "Aktif"
                  : customer?.status === 0
                    ? "Tidak aktif"
                    : customer?.status
              }
            />
            <DetailLine
              icon={<FaCheckCircle />}
              label="Bergabung"
              value={dateTime(customer?.created_at)}
            />
          </div>
        )}
        {error && <p className="mt-4 text-xs text-amber-600">{error}</p>}
      </div>

      <div className="p-5">
        <div className="flex items-center justify-between gap-3">
          <h4 className="flex items-center gap-2 text-sm font-bold text-gray-900">
            <FaUsers className="text-red-500" /> Member Of
          </h4>
          <span className="rounded-full bg-gray-100 px-2 py-1 text-[11px] font-semibold text-gray-500">
            {membershipCount}
          </span>
        </div>
        {membershipTree?.highest_level && (
          <p className="mt-2 text-xs text-gray-400">
            Level tertinggi: {membershipLabel(membershipTree.highest_level)}
          </p>
        )}
        {loading ? (
          <p className="mt-4 text-sm text-gray-400">Memuat relasi...</p>
        ) : membershipItems.length ? (
          <div className="mt-4 space-y-2">
            {membershipItems.map((node) => (
              <MembershipTreeNode
                key={`${node.level}-${node.id}`}
                node={node}
              />
            ))}
          </div>
        ) : (
          <div className="mt-4 rounded-xl bg-gray-50 p-4 text-center text-xs text-gray-400">
            User belum memiliki relasi Member Of.
          </div>
        )}
        <a
          href="/member-of"
          className="mt-4 inline-flex items-center gap-2 text-xs font-semibold text-red-600 hover:underline"
        >
          Lihat semua Member Of <FaExternalLinkAlt className="text-[10px]" />
        </a>
      </div>
    </div>
  );
}

function MembershipTreeNode({
  node,
  depth = 0,
}: {
  node: CustomerMembershipNode;
  depth?: number;
}) {
  const children = Array.isArray(node.children) ? node.children : [];
  return (
    <div className={depth ? "ml-3 border-l border-gray-200 pl-3" : ""}>
      <div className="mb-2 rounded-xl border border-gray-100 bg-gray-50 p-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-gray-800">
              {node.name || "-"}
            </p>
            <p className="mt-1 truncate text-[11px] text-gray-500">
              {node.code || `ID ${node.id}`}
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-white px-2 py-1 text-[10px] font-bold text-red-600 shadow-sm">
            {membershipLabel(node.level)}
          </span>
        </div>
      </div>
      {children.map((child) => (
        <MembershipTreeNode
          key={`${child.level}-${child.id}`}
          node={child}
          depth={depth + 1}
        />
      ))}
    </div>
  );
}

function DetailLine({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value?: string | number | null;
}) {
  return (
    <div className="flex items-start gap-3">
      <span className="mt-0.5 text-gray-400">{icon}</span>
      <div className="min-w-0">
        <p className="text-[11px] font-medium uppercase tracking-wide text-gray-400">
          {label}
        </p>
        <p className="break-words text-sm font-medium text-gray-700">
          {value === undefined || value === null || value === "" ? "-" : value}
        </p>
      </div>
    </div>
  );
}

function State({ text }: { text: string }) {
  return (
    <div className="flex min-h-[180px] items-center justify-center p-8 text-center text-sm text-gray-500">
      {text}
    </div>
  );
}
function Bubble({
  side,
  name,
  message,
  time,
  read,
  attachment,
  onPreviewAttachment,
  onDownloadAttachment,
}: {
  side: "Customer" | "Admin";
  name: string;
  message: string;
  time: string;
  read?: boolean;
  attachment?: string | null;
  onPreviewAttachment?: (attachment: string, fallback: string) => Promise<void>;
  onDownloadAttachment?: (
    attachment: string,
    fallback: string,
  ) => Promise<void>;
}) {
  const admin = side === "Admin";
  return (
    <div className={`flex flex-col ${admin ? "items-end" : "items-start"}`}>
      <div
        className={`max-w-[82%] px-4 py-3 shadow-sm ${admin ? "rounded-3xl bg-blue-600 text-white" : "rounded-2xl border border-gray-100 bg-white text-gray-800"}`}
      >
        <div
          className={`text-xs font-bold ${admin ? "text-blue-100" : "text-gray-500"}`}
        >
          {name}
        </div>
        <p className="mt-1 whitespace-pre-wrap break-words text-sm">
          {message}
        </p>
        {attachment && (
          <div
            className={`mt-3 flex gap-3 border-t pt-2 text-xs font-semibold ${admin ? "border-blue-400 text-white" : "border-gray-100 text-blue-600"}`}
          >
            <button
              onClick={() =>
                void onPreviewAttachment?.(attachment, "lampiran-pesan")
              }
            >
              <FaEye className="mr-1 inline" /> Preview
            </button>
            <button
              onClick={() =>
                void onDownloadAttachment?.(attachment, "lampiran-pesan")
              }
            >
              <FaDownload className="mr-1 inline" /> Download
            </button>
          </div>
        )}
        {!admin && (
          <div className="mt-2 text-[10px] text-gray-400">{dateTime(time)}</div>
        )}
      </div>
      {admin && (
        <div className="mr-2 mt-1 flex items-center gap-1 text-xs text-gray-400">
          <span>{dateTime(time)}</span>
          <span
            className={`inline-flex text-xl ${read ? "text-blue-500" : "text-gray-400"}`}
            title={read ? "Sudah dibaca" : "Belum dibaca"}
            aria-label={read ? "Sudah dibaca" : "Belum dibaca"}
          >
            <BiCheckDouble />
          </span>
        </div>
      )}
    </div>
  );
}

function CategoryManager({
  categories,
  canEdit,
  onEdit,
}: {
  categories: FeedbackCategory[];
  canEdit: boolean;
  onEdit: (value: FeedbackCategory) => void;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-sm">
      <div className="grid grid-cols-[1fr_1fr_2fr_auto] gap-4 border-b bg-gray-50 px-5 py-3 text-xs font-bold uppercase text-gray-500">
        <span>Nama</span>
        <span>Tipe</span>
        <span>Deskripsi</span>
        <span>Status</span>
      </div>
      {categories.length === 0 ? (
        <State text="Belum ada kategori." />
      ) : (
        categories.map((item) => (
          <button
            key={String(item.id ?? item.name)}
            disabled={!canEdit}
            onClick={() => onEdit(item)}
            className="grid w-full grid-cols-[1fr_1fr_2fr_auto] gap-4 border-b px-5 py-4 text-left text-sm hover:bg-gray-50 disabled:cursor-default"
          >
            <span className="font-semibold text-gray-900">
              {item.feedback_category_name}
            </span>
            <span className="text-gray-500">{item.type || "-"}</span>
            <span className="text-gray-500">{item.description || "-"}</span>
            <span
              className={`rounded-full px-2 py-1 text-xs font-semibold ${item.disabled ? "bg-gray-100 text-gray-600" : "bg-emerald-100 text-emerald-700"}`}
            >
              {item.disabled ? "Nonaktif" : "Aktif"}
            </span>
          </button>
        ))
      )}
    </div>
  );
}

function CategoryModal({
  value,
  token,
  onClose,
  onSaved,
}: {
  value: FeedbackCategory;
  token: string | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [name, setName] = useState(value.feedback_category_name);
  const [type, setType] = useState<FeedbackType | "">(value.type || "");
  const [description, setDescription] = useState(value.description || "");
  const [disabled, setDisabled] = useState(Boolean(value.disabled));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!token || !name.trim() || saving) return;
    const editingExistingCategory = value.name.trim() !== "";
    if (editingExistingCategory && value.id === undefined) {
      setError(
        "ID kategori tidak tersedia pada response API. Muat ulang daftar kategori sebelum mengedit.",
      );
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await saveCategory(
        token,
        {
          feedback_category_name: name.trim(),
          type,
          description: description.trim(),
          disabled: disabled ? 1 : 0,
        },
        value.id,
      );
      await onSaved();
    } catch (err) {
      setError(errorText(err));
    } finally {
      setSaving(false);
    }
  }
  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/50 p-4">
      <form
        onSubmit={submit}
        className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl"
      >
        <div className="flex justify-between">
          <h2 className="text-lg font-bold">
            {value.name ? "Edit Kategori" : "Tambah Kategori"}
          </h2>
          <button type="button" onClick={onClose}>
            <FaTimes />
          </button>
        </div>
        {error && (
          <p className="mt-3 rounded-lg bg-red-50 p-2 text-sm text-red-700">
            {error}
          </p>
        )}
        <label className="mt-4 block text-sm font-semibold">
          Nama kategori *
        </label>
        <input
          autoFocus
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          className="mt-1 w-full rounded-xl border p-3"
        />
        <label className="mt-4 block text-sm font-semibold">Tipe</label>
        <select
          value={type}
          onChange={(e) => setType(e.target.value as FeedbackType | "")}
          className="mt-1 w-full rounded-xl border p-3"
        >
          <option value="">Pilih tipe (opsional)</option>
          <option>All</option>
          <option>Masukan</option>
          <option>Kendala</option>
        </select>
        <label className="mt-4 block text-sm font-semibold">Deskripsi</label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={4}
          className="mt-1 w-full rounded-xl border p-3"
        />
        <label className="mt-4 flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={disabled}
            onChange={(e) => setDisabled(e.target.checked)}
          />
          Nonaktifkan kategori
        </label>
        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border px-4 py-2"
          >
            Batal
          </button>
          <button
            disabled={saving || !name.trim()}
            className="rounded-xl bg-red-500 px-4 py-2 font-semibold text-white disabled:opacity-50"
          >
            {saving ? "Menyimpan..." : "Simpan"}
          </button>
        </div>
      </form>
    </div>
  );
}

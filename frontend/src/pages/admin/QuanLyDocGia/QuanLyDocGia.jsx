import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useToast } from "../../../context/ToastContext";
import { fmtDate } from "../../../lib/format";
import {
  bulkPatronRemind,
  bulkPatronStatus,
  deletePatron,
  getPatron,
  getPatronStats,
  listPatrons,
  patronForm,
  patronOptions,
  savePatron,
} from "../../../lib/patrons";
import PatronEditor from "./PatronEditor";
import PatronHistoryModal from "./PatronHistoryModal";
import Section2 from "./Section2";

const STATUS_MAP = {
  active: {
    label: "Đang hoạt động",
    badge: "bg-[#ECFDF5] text-[#065F46]",
    dot: "bg-[#065F46]",
  },
  warning: {
    label: "Cảnh báo",
    badge: "bg-[#FFFBEB] text-[#92400E]",
    dot: "bg-[#92400E]",
  },
  locked: {
    label: "Khóa thẻ",
    badge: "bg-[#FEF2F2] text-[#991B1B]",
    dot: "bg-[#991B1B]",
  },
  expired: {
    label: "Hết hạn",
    badge: "bg-surface-container text-on-surface-variant",
    dot: "bg-outline",
  },
};

const control =
  "w-full h-10 px-3 border border-outline-variant rounded-sm bg-surface-container-lowest text-sm focus:outline-none focus:ring-2 focus:ring-primary";
const button =
  "px-4 py-2 rounded-sm border border-outline-variant bg-surface-container-lowest hover:bg-surface-container text-sm disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer";
//const primary = `${button} bg-primary text-on-primary border-transparent hover:bg-primary-container font-semibold`;
const primary = `${button} bg-[#4f46e5] text-white border-[#4f46e5] hover:bg-[#4338ca] font-semibold shadow-sm`;
const typeName = (name) =>
  name?.replace(/Học sinh/g, "Sinh viên").replace(/Giáo viên/g, "Giảng viên") ||
  "Chưa phân nhóm";

const initialsOf = (name) => {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return "ĐG";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

const todayYmd = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" }).format(
    new Date(),
  );

export default function QuanLyDocGia() {
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const q = params.get("q") || "";
  const status = params.get("status") || "";
  const patronType = params.get("patronType") || "";
  const pageSize = Math.min(
    100,
    Math.max(10, Number.parseInt(params.get("pageSize"), 10) || 10),
  );
  const page = Math.max(1, Number.parseInt(params.get("page"), 10) || 1);

  const [refresh, setRefresh] = useState(0);
  const [result, setResult] = useState({
    key: "",
    data: [],
    pagination: { total: 0, page: 1, pageCount: 1, pageSize: 10 },
    error: "",
  });
  const [stats, setStats] = useState(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [types, setTypes] = useState([]);
  const [selected, setSelected] = useState([]);
  const [editor, setEditor] = useState(null);
  const [historyId, setHistoryId] = useState("");
  const [mutation, setMutation] = useState("");
  const [bulkBusy, setBulkBusy] = useState("");
  const busy = useRef(false);

  const requestKey = JSON.stringify([
    q,
    status,
    patronType,
    page,
    pageSize,
    refresh,
  ]);
  const loading = result.key !== requestKey;

  useEffect(() => {
    let active = true;
    patronOptions()
      .then((res) => {
        if (active) setTypes(res.patronTypes || []);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    getPatronStats()
      .then((res) => {
        if (active) setStats(res);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setStatsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refresh]);

  useEffect(() => {
    let active = true;
    listPatrons({ q, status, patronType, page, pageSize })
      .then((response) => {
        if (active) {
          setResult({
            key: requestKey,
            data: response.data || [],
            pagination: response.meta?.pagination || {
              total: 0,
              page: 1,
              pageCount: 1,
              pageSize,
            },
            error: "",
          });
          setSelected([]);
        }
      })
      .catch((error) => {
        if (active) {
          setResult({
            key: requestKey,
            data: [],
            pagination: { total: 0, page: 1, pageCount: 1, pageSize },
            error: error.message,
          });
        }
      });
    return () => {
      active = false;
    };
  }, [q, status, patronType, page, pageSize, refresh, requestKey]);

  function updateQuery(next) {
    const merged = {
      ...((next.q ?? q) ? { q: next.q ?? q } : {}),
      ...((next.status ?? status) ? { status: next.status ?? status } : {}),
      ...((next.patronType ?? patronType)
        ? { patronType: next.patronType ?? patronType }
        : {}),
      ...(next.page ? { page: String(next.page) } : {}),
      ...(next.pageSize && next.pageSize !== 10
        ? { pageSize: String(next.pageSize) }
        : pageSize !== 10 && next.pageSize === undefined
          ? { pageSize: String(pageSize) }
          : {}),
    };
    setParams(merged);
  }

  function search(event) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    updateQuery({
      q: String(fields.get("q") || "").trim(),
      status: String(fields.get("status") || ""),
      patronType: String(fields.get("patronType") || ""),
      page: 1,
    });
    setRefresh((n) => n + 1);
  }

  function resetFilters() {
    setParams({});
    setRefresh((n) => n + 1);
  }

  const rows = result.data || [];
  const allChecked =
    rows.length > 0 && rows.every((r) => selected.includes(r.documentId));

  function toggleAll(checked) {
    setSelected(checked ? rows.map((r) => r.documentId) : []);
  }

  function toggleOne(id) {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  async function mutate(patron, action) {
    if (busy.current) return;
    const isDelete = action === "delete";
    if (
      isDelete &&
      !window.confirm(
        `Xóa hồ sơ “${patron.fullName}”? Hồ sơ có lịch sử mượn hoặc yêu cầu mượn sẽ không thể xóa.`,
      )
    ) {
      return;
    }
    busy.current = true;
    setMutation(patron.documentId);
    try {
      if (isDelete) {
        await deletePatron(patron.documentId);
      } else {
        const { data } = await getPatron(patron.documentId);
        await savePatron(patron.documentId, {
          ...patronForm(data),
          cardStatus: data.cardStatus === "locked" ? "active" : "locked",
        });
      }
      toast(isDelete ? "Đã xóa hồ sơ độc giả" : "Đã cập nhật trạng thái thẻ");
      setRefresh((n) => n + 1);
    } catch (error) {
      toast(error.message);
    } finally {
      busy.current = false;
      setMutation("");
    }
  }

  async function runBulkStatus(nextStatus) {
    if (!selected.length || bulkBusy) return;
    const verb = nextStatus === "locked" ? "khóa" : "mở khóa";
    if (
      !window.confirm(
        `Xác nhận ${verb} thẻ cho ${selected.length} độc giả đã chọn?`,
      )
    )
      return;
    setBulkBusy(nextStatus);
    try {
      const res = await bulkPatronStatus(selected, nextStatus);
      toast(`Đã ${verb} thẻ cho ${res.updated} độc giả`);
      setRefresh((n) => n + 1);
    } catch (error) {
      toast(error.message);
    } finally {
      setBulkBusy("");
    }
  }

  async function runBulkRemind() {
    if (!selected.length || bulkBusy) return;
    setBulkBusy("remind");
    try {
      const res = await bulkPatronRemind(selected);
      const sent = res.sent?.length || 0;
      const skipped = res.skipped?.length || 0;
      const failed = res.failed?.length || 0;
      toast(
        `Đã gửi nhắc nhở: ${sent} thành công · ${skipped} bỏ qua (không có email/sách mượn) · ${failed} lỗi`,
      );
    } catch (error) {
      toast(error.message);
    } finally {
      setBulkBusy("");
    }
  }

  function exportCsv() {
    if (!rows.length) {
      toast("Không có dữ liệu để xuất");
      return;
    }
    const header = [
      "Mã SV/CB",
      "Họ tên",
      "Nhóm độc giả",
      "Lớp/Đơn vị",
      "Mã thẻ",
      "Trạng thái",
      "Hạn thẻ",
      "Email",
      "SĐT",
      "Đang mượn",
      "Quá hạn",
    ];
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const body = rows.map((p) => [
      p.studentCode,
      p.fullName,
      typeName(p.patronType?.name),
      p.className || "",
      p.cardBarcode || "",
      STATUS_MAP[p.cardStatus]?.label || p.cardStatus,
      p.cardExpiresAt || "",
      p.email || "",
      p.phone || "",
      p.circulation?.borrowingCount ?? 0,
      p.circulation?.overdueCount ?? 0,
    ]);
    const csv =
      "\uFEFF" +
      [header, ...body].map((r) => r.map(esc).join(",")).join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `danh-sach-doc-gia-trang-${result.pagination.page}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast("Đã xuất danh sách độc giả trang hiện tại (CSV)");
  }

  return (
    <div className="space-y-6 text-on-surface">
      <header className="flex flex-wrap justify-between items-center gap-4">
        <div>
          <p className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant font-semibold">
            BẠN ĐỌC & HỒ SƠ
          </p>
          <h1 className="font-headline-xl text-headline-xl font-bold mt-1">
            Quản lý độc giả
          </h1>
          <p className="mt-1 text-on-surface-variant">
            Cấp thẻ, theo dõi lưu thông, quản lý định mức và liên kết tài khoản
            thư viện HaUI.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            className={`${button} flex items-center gap-1.5`}
            onClick={exportCsv}
            disabled={loading || rows.length === 0}
          >
            <span className="material-symbols-outlined text-[18px] text-primary">
              download
            </span>
            Xuất CSV
          </button>
          <button
            type="button"
            className={`${primary} flex items-center gap-1.5`}
            disabled={!!mutation || !!editor}
            onClick={() => setEditor({ id: "", key: Date.now() })}
          >
            <span className="material-symbols-outlined text-[18px]">
              person_add
            </span>
            Thêm độc giả
          </button>
        </div>
      </header>

      <Section2
        stats={stats}
        loading={statsLoading}
        onSelectFilter={(nextStatus) => {
          updateQuery({ status: nextStatus, page: 1 });
          setRefresh((n) => n + 1);
        }}
      />

      {editor && (
        <PatronEditor
          key={editor.key}
          documentId={editor.id}
          onClose={() => setEditor(null)}
          onSaved={(message) => {
            setEditor(null);
            setRefresh((n) => n + 1);
            toast(message);
          }}
        />
      )}

      {historyId && (
        <PatronHistoryModal
          documentId={historyId}
          onClose={() => setHistoryId("")}
        />
      )}

      <section
        className="bg-surface-container-lowest rounded-sm shadow-sm p-5 space-y-4"
        aria-label="Danh sách độc giả"
      >
        <form
          key={`${q}|${status}|${patronType}`}
          onSubmit={search}
          className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
        >
          <label className="md:col-span-5 space-y-1">
            <span className="block text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
              Tìm độc giả
            </span>
            <input
              type="search"
              name="q"
              defaultValue={q}
              className={control}
              placeholder="Họ tên, mã SV/CB, mã thẻ, lớp hoặc email"
            />
          </label>
          <label className="md:col-span-3 space-y-1">
            <span className="block text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
              Nhóm độc giả
            </span>
            <select
              name="patronType"
              defaultValue={patronType}
              className={control}
            >
              <option value="">Tất cả nhóm độc giả</option>
              {types.map((t) => (
                <option key={t.documentId} value={t.documentId}>
                  {typeName(t.name)}
                </option>
              ))}
            </select>
          </label>
          <label className="md:col-span-2 space-y-1">
            <span className="block text-xs font-semibold uppercase tracking-wider text-on-surface-variant">
              Trạng thái
            </span>
            <select name="status" defaultValue={status} className={control}>
              <option value="">Tất cả trạng thái</option>
              {Object.entries(STATUS_MAP).map(([value, item]) => (
                <option key={value} value={value}>
                  {item.label}
                </option>
              ))}
              <option value="overdue">Đang có sách quá hạn</option>
            </select>
          </label>
          <div className="md:col-span-2 flex gap-2">
            <button type="submit" className={`${primary} flex-1`}>
              Tìm kiếm
            </button>
            <button type="button" className={button} onClick={resetFilters}>
              Đặt lại
            </button>
          </div>
        </form>

        <div className="flex flex-wrap items-center justify-between gap-3 bg-surface-container-low px-3 py-2 rounded-sm text-sm">
          <div className="flex flex-wrap items-center gap-3">
            <span className="flex items-center gap-1.5 text-on-surface-variant">
              <span className="font-semibold text-on-surface">Đã chọn:</span>
              <span className="bg-primary-container text-on-primary px-1.5 py-0.5 rounded-sm font-mono text-xs font-bold">
                {selected.length}
              </span>
              độc giả
            </span>
            <span className="text-outline">|</span>
            <button
              type="button"
              disabled={!selected.length || !!bulkBusy}
              onClick={runBulkRemind}
              className="text-primary hover:underline font-medium disabled:opacity-40 cursor-pointer"
            >
              {bulkBusy === "remind"
                ? "Đang gửi nhắc nhở…"
                : "Gửi nhắc nhở hàng loạt"}
            </button>
            <button
              type="button"
              disabled={!selected.length || !!bulkBusy}
              onClick={() => runBulkStatus("locked")}
              className="text-error hover:underline font-medium disabled:opacity-40 cursor-pointer"
            >
              {bulkBusy === "locked" ? "Đang khóa thẻ…" : "Khóa thẻ được chọn"}
            </button>
            <button
              type="button"
              disabled={!selected.length || !!bulkBusy}
              onClick={() => runBulkStatus("active")}
              className="text-secondary hover:underline font-medium disabled:opacity-40 cursor-pointer"
            >
              {bulkBusy === "active" ? "Đang mở thẻ…" : "Mở thẻ được chọn"}
            </button>
          </div>
          <p role="status" className="text-xs text-on-surface-variant">
            {loading
              ? "Đang tải danh sách…"
              : `Tìm thấy ${result.pagination.total} độc giả`}
          </p>
        </div>

        {!loading && result.error && (
          <p
            role="alert"
            className="p-3 bg-error-container text-on-error-container rounded-sm text-sm"
          >
            {result.error}{" "}
            <button
              type="button"
              className="underline font-semibold"
              onClick={() => setRefresh((n) => n + 1)}
            >
              Thử lại
            </button>
          </p>
        )}

        <div className="overflow-x-auto" aria-busy={loading}>
          <table className="w-full text-sm text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-low text-on-surface-variant font-label-sm text-label-sm uppercase tracking-wider">
                <th className="w-10 p-3 text-center">
                  <input
                    type="checkbox"
                    aria-label="Chọn tất cả độc giả trên trang"
                    checked={allChecked}
                    onChange={(e) => toggleAll(e.target.checked)}
                    className="rounded-sm accent-primary cursor-pointer"
                  />
                </th>
                <th className="p-3 whitespace-nowrap">Độc giả</th>
                <th className="p-3 whitespace-nowrap">Mã SV/CB & Lớp</th>
                <th className="p-3 whitespace-nowrap">Thẻ thư viện</th>
                <th className="p-3 whitespace-nowrap">Liên hệ & Tài khoản</th>
                <th className="p-3 whitespace-nowrap">Sách đang mượn</th>
                <th className="p-3 whitespace-nowrap">Trạng thái</th>
                <th className="p-3 text-right whitespace-nowrap">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container">
              {!loading && !result.error && rows.length === 0 && (
                <tr>
                  <td
                    colSpan={8}
                    className="p-8 text-center text-on-surface-variant"
                  >
                    Chưa có độc giả phù hợp.
                  </td>
                </tr>
              )}
              {!loading &&
                rows.map((patron) => {
                  const st = STATUS_MAP[patron.cardStatus] || STATUS_MAP.active;
                  const circ = patron.circulation || {
                    borrowingCount: 0,
                    overdueCount: 0,
                    maxBooks: patron.patronType?.maxBooks || 0,
                  };
                  const maxBooks =
                    circ.maxBooks || patron.patronType?.maxBooks || 0;
                  const fillPct =
                    maxBooks > 0
                      ? Math.min(
                          100,
                          Math.round((circ.borrowingCount / maxBooks) * 100),
                        )
                      : 0;
                  const isRowBusy = mutation === patron.documentId;

                  return (
                    <tr
                      key={patron.documentId}
                      className={`hover:bg-surface-container-low/70 transition-colors ${
                        circ.overdueCount > 0 ? "bg-error-container/10" : ""
                      }`}
                    >
                      <td className="p-3 text-center">
                        <input
                          type="checkbox"
                          aria-label={`Chọn ${patron.fullName}`}
                          checked={selected.includes(patron.documentId)}
                          onChange={() => toggleOne(patron.documentId)}
                          className="rounded-sm accent-primary cursor-pointer"
                        />
                      </td>
                      <td className="p-3 min-w-48">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs shrink-0">
                            {initialsOf(patron.fullName)}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold truncate">
                              {patron.fullName}
                            </p>
                            <p className="text-xs text-on-surface-variant">
                              {typeName(patron.patronType?.name)}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="p-3 whitespace-nowrap">
                        <p className="font-mono font-semibold">
                          {patron.studentCode}
                        </p>
                        <p className="text-xs text-on-surface-variant mt-0.5">
                          {patron.className || "—"}
                        </p>
                      </td>
                      <td className="p-3 whitespace-nowrap">
                        <div className="inline-flex items-center gap-1 px-2 py-0.5 bg-surface-container font-mono text-xs rounded-sm">
                          <span className="material-symbols-outlined text-[14px] text-outline">
                            barcode
                          </span>
                          <span>{patron.cardBarcode || "Chưa cấp mã thẻ"}</span>
                        </div>
                        <p
                          className={`text-xs mt-1 ${patron.cardExpiresAt && patron.cardExpiresAt < todayYmd() ? "text-error font-semibold" : "text-on-surface-variant"}`}
                        >
                          {patron.cardExpiresAt
                            ? `Hạn thẻ: ${fmtDate(patron.cardExpiresAt)}${patron.cardExpiresAt < todayYmd() ? " (Đã hết hạn)" : ""}`
                            : "Không đặt hạn thẻ"}
                        </p>
                      </td>
                      <td className="p-3 min-w-44">
                        <p className="text-xs truncate max-w-[220px]">
                          {patron.email || patron.phone || "—"}
                        </p>
                        {patron.parentPhone && (
                          <p className="text-xs text-on-surface-variant mt-0.5">
                            LH: {patron.parentPhone}{" "}
                            {patron.parentName ? `(${patron.parentName})` : ""}
                          </p>
                        )}
                        <p className="text-xs text-on-surface-variant mt-0.5">
                          TK: {patron.user?.username || "Chưa liên kết"}
                          {patron.user?.blocked ? (
                            <span className="text-error font-semibold">
                              {" "}
                              · Bị chặn
                            </span>
                          ) : (
                            ""
                          )}
                        </p>
                      </td>
                      <td className="p-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-semibold ${circ.overdueCount > 0 ? "text-error" : "text-on-surface"}`}
                          >
                            {circ.borrowingCount}
                            <span className="text-on-surface-variant font-normal text-xs">
                              /{maxBooks} cuốn
                            </span>
                          </span>
                          <div className="w-16 h-2 bg-surface-container rounded-sm overflow-hidden">
                            <div
                              className={`h-full ${circ.overdueCount > 0 ? "bg-error" : "bg-primary"}`}
                              style={{ width: `${fillPct}%` }}
                            />
                          </div>
                        </div>
                        <p
                          className={`text-xs mt-0.5 ${circ.overdueCount > 0 ? "text-error font-semibold" : "text-on-surface-variant"}`}
                        >
                          {circ.overdueCount > 0
                            ? `Quá hạn ${circ.overdueCount} cuốn`
                            : circ.borrowingCount > 0 && circ.nearestDueDate
                              ? `Hạn gần nhất ${fmtDate(circ.nearestDueDate)}`
                              : "Chưa mượn sách"}
                        </p>
                      </td>
                      <td className="p-3 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-sm text-xs font-medium ${st.badge}`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${st.dot}`}
                          />
                          {st.label}
                        </span>
                      </td>
                      <td className="p-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            className="p-1.5 hover:bg-surface-container text-on-surface-variant hover:text-primary rounded-sm cursor-pointer disabled:opacity-40"
                            title="Xem / Sửa hồ sơ"
                            disabled={!!mutation || !!editor}
                            onClick={() =>
                              setEditor({
                                id: patron.documentId,
                                key: patron.documentId + Date.now(),
                              })
                            }
                          >
                            <span className="material-symbols-outlined text-[18px]">
                              edit
                            </span>
                          </button>
                          <button
                            type="button"
                            className="p-1.5 hover:bg-surface-container text-on-surface-variant hover:text-primary rounded-sm cursor-pointer disabled:opacity-40"
                            title="Lịch sử mượn trả"
                            disabled={!!mutation}
                            onClick={() => setHistoryId(patron.documentId)}
                          >
                            <span className="material-symbols-outlined text-[18px]">
                              history
                            </span>
                          </button>
                          <button
                            type="button"
                            className={`p-1.5 hover:bg-surface-container rounded-sm cursor-pointer disabled:opacity-40 ${
                              patron.cardStatus === "locked"
                                ? "text-secondary"
                                : "text-on-surface-variant hover:text-error"
                            }`}
                            title={
                              patron.cardStatus === "locked"
                                ? "Mở khóa thẻ"
                                : "Khóa thẻ"
                            }
                            disabled={!!mutation || !!editor}
                            onClick={() => mutate(patron, "status")}
                          >
                            <span className="material-symbols-outlined text-[18px]">
                              {isRowBusy
                                ? "hourglass_top"
                                : patron.cardStatus === "locked"
                                  ? "lock_open"
                                  : "lock"}
                            </span>
                          </button>
                          <button
                            type="button"
                            className="p-1.5 hover:bg-surface-container text-on-surface-variant hover:text-error rounded-sm cursor-pointer disabled:opacity-40"
                            title="Xóa hồ sơ"
                            disabled={!!mutation || !!editor}
                            onClick={() => mutate(patron, "delete")}
                          >
                            <span className="material-symbols-outlined text-[18px]">
                              delete
                            </span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>

        <nav
          aria-label="Phân trang độc giả"
          className="flex flex-wrap justify-between items-center gap-3 pt-2 border-t border-surface-container"
        >
          <div className="flex items-center gap-2 text-sm text-on-surface-variant">
            <span>Hiển thị:</span>
            <select
              aria-label="Số dòng mỗi trang"
              value={pageSize}
              onChange={(e) => {
                updateQuery({ pageSize: Number(e.target.value), page: 1 });
                setRefresh((n) => n + 1);
              }}
              className="h-8 px-2 bg-surface-container-low rounded-sm border border-outline-variant text-on-surface text-xs cursor-pointer"
            >
              {[10, 20, 50, 100].map((size) => (
                <option key={size} value={size}>
                  {size} độc giả / trang
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm text-on-surface-variant">
              Trang {result.pagination.page} / {result.pagination.pageCount}
            </span>
            <button
              type="button"
              className={button}
              disabled={loading || result.pagination.page <= 1}
              onClick={() => updateQuery({ page: result.pagination.page - 1 })}
            >
              Trang trước
            </button>
            <button
              type="button"
              className={button}
              disabled={
                loading || result.pagination.page >= result.pagination.pageCount
              }
              onClick={() => updateQuery({ page: result.pagination.page + 1 })}
            >
              Trang sau
            </button>
          </div>
        </nav>
      </section>
    </div>
  );
}

import { useState } from 'react';
import { api } from '../../../lib/api';
import { useToast } from '../../../context/ToastContext';

export default function DanhSachBanDoc({ rows, onRefresh }) {
  const toast = useToast();
  const [q, setQ] = useState('');
  const [selected, setSelected] = useState([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [sending, setSending] = useState(false);

  const keyword = q.trim().toLowerCase();
  const filtered = rows.filter((r) => {
    if (!keyword) return true;
    const hay = [r.patronName, r.studentCode, r.className, r.bookTitle, r.accessionNo]
      .filter(Boolean)
      .join(' ')
      .toLowerCase();
    return hay.includes(keyword);
  });

  const pageCount = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pagedRows = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const allPageChecked = pagedRows.length > 0 && pagedRows.every((r) => selected.includes(r.loanItemId));

  const toggleAll = (checked) => {
    if (checked) {
      const ids = new Set([...selected, ...pagedRows.map((r) => r.loanItemId)]);
      setSelected([...ids]);
    } else {
      const pageSet = new Set(pagedRows.map((r) => r.loanItemId));
      setSelected((prev) => prev.filter((id) => !pageSet.has(id)));
    }
  };

  const toggleOne = (id) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const sendReminders = async (ids) => {
    if (!ids.length) {
      toast('Vui lòng chọn ít nhất một trường hợp quá hạn');
      return;
    }
    setSending(true);
    try {
      const res = await api('/notifications/remind', {
        method: 'POST',
        body: { loanItemIds: ids },
      });
      toast(`Đã gửi ${res.sent?.length || 0} email nhắc nhở${res.failed?.length ? `; thất bại ${res.failed.length}` : ''}`);
    } catch (e) {
      toast(e.message || 'Không gửi được email nhắc nhở');
    } finally {
      setSending(false);
    }
  };

  const toggleLockPatron = async (row) => {
    const isLocked = row.cardStatus === 'locked';
    const actionLabel = isLocked ? 'Mở khóa' : 'Khóa';
    if (!window.confirm(`${actionLabel} thẻ thư viện của độc giả ${row.patronName} (${row.studentCode})?`)) return;
    try {
      await api(`/patrons/manage/${encodeURIComponent(row.patronDocumentId)}/toggle-lock`, { method: 'POST' });
      toast(`Đã ${actionLabel.toLowerCase()} thẻ của ${row.patronName}`);
      onRefresh?.();
    } catch (e) {
      toast(e.message || 'Không cập nhật được trạng thái thẻ');
    }
  };

  const exportOverdueCsv = () => {
    if (!filtered.length) {
      toast('Không có bản ghi trễ hạn để xuất');
      return;
    }
    const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const headers = ['Mã độc giả', 'Họ tên', 'Lớp / Đơn vị', 'Nhan đề sách', 'Mã ĐKCB', 'Hạn trả', 'Số ngày trễ', 'Phí phạt tạm tính'];
    const lines = [
      headers.map(cell).join(','),
      ...filtered.map((r) => [
        r.studentCode,
        r.patronName,
        r.className,
        r.bookTitle,
        r.accessionNo,
        r.dueDate,
        r.lateDays,
        r.estimatedFine,
      ].map(cell).join(',')),
    ];
    const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ban-doc-tre-han-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast(`Đã xuất ${filtered.length} trường hợp trễ hạn`);
  };

  const formatDate = (d) => (d ? new Date(`${d}T00:00:00`).toLocaleDateString('vi-VN') : '—');

  return (
    <div className="bg-surface-container-lowest rounded-md shadow-sm overflow-hidden">
      <div className="p-space-lg border-b border-surface-container flex flex-col md:flex-row md:items-center justify-between gap-space-md bg-surface-container-lowest">
        <div>
          <div className="flex items-center gap-space-xs">
            <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold">
              Danh sách bạn đọc trễ hạn
            </h3>
            <span className="px-2 py-0.5 bg-error-container text-on-error-container font-label-sm text-label-sm font-bold rounded-sm">
              {filtered.length} trường hợp
            </span>
          </div>
          <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
            Các tài liệu đang quá hạn chưa hoàn trả cần đôn đốc thu hồi hoặc khóa thẻ tạm thời
          </p>
        </div>

        <div className="flex items-center gap-space-sm flex-wrap">
          <input
            type="search"
            className="h-9 px-3 bg-surface-container-low rounded-sm text-sm text-on-surface w-60"
            placeholder="Tìm độc giả, tên sách, ĐKCB…"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              setPage(1);
            }}
          />
          <button
            type="button"
            disabled={sending || filtered.length === 0}
            className="flex items-center gap-1.5 px-3.5 py-1.5 bg-error text-on-error hover:bg-error/90 font-label-md text-label-md rounded-sm shadow-sm transition-colors disabled:opacity-50"
            onClick={() => sendReminders(selected.length ? selected : filtered.map((r) => r.loanItemId))}
          >
            <span className="material-symbols-outlined text-[18px]">forward_to_inbox</span>
            <span>
              {sending
                ? 'Đang gửi...'
                : selected.length
                  ? `Gửi nhắc nhở đã chọn (${selected.length})`
                  : `Gửi email cảnh báo tất cả (${filtered.length})`}
            </span>
          </button>
          <button
            type="button"
            className="flex items-center gap-1.5 px-3 py-1.5 bg-surface-container-low hover:bg-surface-container text-on-surface font-label-md text-label-md rounded-sm transition-colors"
            onClick={exportOverdueCsv}
          >
            <span className="material-symbols-outlined text-[18px] text-on-surface-variant">download</span>
            <span>Xuất CSV xử lý</span>
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse rounded-none">
          <thead>
            <tr className="bg-surface-container-low text-outline font-label-sm text-label-sm uppercase tracking-wider border-b border-surface-container">
              <th className="py-2.5 px-4 w-12 text-center">
                <input
                  className="rounded-sm accent-primary cursor-pointer"
                  type="checkbox"
                  checked={allPageChecked}
                  onChange={(e) => toggleAll(e.target.checked)}
                />
              </th>
              <th className="py-2.5 px-4 font-semibold">Mã độc giả & Họ tên</th>
              <th className="py-2.5 px-4 font-semibold">Lớp / Đơn vị</th>
              <th className="py-2.5 px-4 font-semibold">Nhan đề sách đang mượn</th>
              <th className="py-2.5 px-4 font-semibold">Mã ĐKCB</th>
              <th className="py-2.5 px-4 font-semibold">Ngày hẹn trả</th>
              <th className="py-2.5 px-4 font-semibold text-center">Số ngày trễ</th>
              <th className="py-2.5 px-4 font-semibold text-right">Phí phạt tạm tính</th>
              <th className="py-2.5 px-4 font-semibold text-center">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-container text-body-md text-on-surface">
            {pagedRows.length === 0 && (
              <tr>
                <td colSpan={9} className="p-8 text-center text-on-surface-variant">
                  Không có bạn đọc trễ hạn phù hợp.
                </td>
              </tr>
            )}
            {pagedRows.map((row) => (
              <tr key={row.loanItemId} className="hover:bg-surface-container-low/60 transition-colors">
                <td className="py-2 px-4 text-center">
                  <input
                    className="rounded-sm accent-primary cursor-pointer"
                    type="checkbox"
                    checked={selected.includes(row.loanItemId)}
                    onChange={() => toggleOne(row.loanItemId)}
                  />
                </td>
                <td className="py-2 px-4">
                  <div className="font-semibold text-on-surface flex items-center gap-1.5">
                    <span>{row.patronName}</span>
                    {row.cardStatus === 'locked' && (
                      <span className="px-1.5 py-0.2 bg-error-container text-error text-[10px] rounded-sm font-bold">
                        Đã khóa thẻ
                      </span>
                    )}
                  </div>
                  <div className="font-code-md text-code-md text-outline">{row.studentCode}</div>
                </td>
                <td className="py-2 px-4 font-medium">{row.className || '—'}</td>
                <td className="py-2 px-4">
                  <div className="font-medium text-on-surface line-clamp-1">{row.bookTitle}</div>
                  {row.publisher && (
                    <div className="font-body-sm text-body-sm text-on-surface-variant">{row.publisher}</div>
                  )}
                </td>
                <td className="py-2 px-4">
                  <span className="font-code-md text-code-md bg-surface-container-low px-1.5 py-0.5 rounded-sm text-on-surface font-semibold">
                    {row.accessionNo}
                  </span>
                </td>
                <td className="py-2 px-4 font-code-md text-code-md">{formatDate(row.dueDate)}</td>
                <td className="py-2 px-4 text-center">
                  <span className="px-2 py-0.5 bg-error-container text-on-error-container font-label-sm text-label-sm font-bold rounded-sm">
                    {row.lateDays} ngày
                  </span>
                </td>
                <td className="py-2 px-4 text-right font-code-md text-code-md font-semibold text-error">
                  {row.estimatedFine.toLocaleString('vi-VN')} ₫
                </td>
                <td className="py-2 px-4 text-center">
                  <div className="flex items-center justify-center gap-1">
                    <button
                      type="button"
                      disabled={sending || !row.email}
                      className="p-1 hover:bg-surface-container text-primary rounded-sm transition-colors disabled:opacity-40"
                      title={row.email ? `Gửi email nhắc nhở (${row.email})` : 'Độc giả chưa có email'}
                      onClick={() => sendReminders([row.loanItemId])}
                    >
                      <span className="material-symbols-outlined text-[18px]">mail</span>
                    </button>
                    <button
                      type="button"
                      className={`p-1 hover:bg-surface-container rounded-sm transition-colors ${row.cardStatus === 'locked' ? 'text-secondary' : 'text-on-surface-variant hover:text-error'}`}
                      title={row.cardStatus === 'locked' ? 'Mở khóa thẻ' : 'Khóa thẻ tạm thời'}
                      onClick={() => toggleLockPatron(row)}
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        {row.cardStatus === 'locked' ? 'lock_open' : 'lock_person'}
                      </span>
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="p-space-md bg-surface-container-low flex flex-col sm:flex-row items-center justify-between gap-space-md border-t border-surface-container font-body-sm text-body-sm text-on-surface-variant">
        <div className="flex items-center gap-space-xs">
          <span>Hiển thị</span>
          <select
            className="bg-surface-container-lowest text-on-surface px-2 py-1 rounded-sm border border-surface-container text-body-sm"
            value={pageSize}
            onChange={(e) => {
              setPageSize(Number(e.target.value));
              setPage(1);
            }}
          >
            <option value={10}>10 / trang</option>
            <option value={25}>25 / trang</option>
            <option value={50}>50 / trang</option>
          </select>
          <span>
            | Trang {currentPage} / {pageCount} (Tổng {filtered.length} trường hợp)
          </span>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            className="px-2.5 py-1 bg-surface-container-lowest text-on-surface rounded-sm hover:bg-surface-container transition-colors disabled:opacity-50"
            disabled={currentPage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Trước
          </button>
          <span className="px-2 font-semibold text-primary">{currentPage}</span>
          <button
            type="button"
            className="px-2.5 py-1 bg-surface-container-lowest text-on-surface rounded-sm hover:bg-surface-container transition-colors disabled:opacity-50"
            disabled={currentPage >= pageCount}
            onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
          >
            Sau
          </button>
        </div>
      </div>
    </div>
  );
}

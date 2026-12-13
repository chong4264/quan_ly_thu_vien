const CONDITION_BADGES = {
  new: { label: 'Mới', cls: 'bg-secondary-container/40 text-on-secondary-container' },
  good: { label: 'Tốt', cls: 'bg-surface-container-high text-on-surface' },
  worn: { label: 'Cũ / Hao mòn', cls: 'bg-tertiary-fixed/50 text-tertiary' },
  damaged: { label: 'Hư hỏng', cls: 'bg-error-container text-error' },
};

const STATUS_BADGES = {
  available: { label: 'Có sẵn trên kệ', dot: 'bg-secondary', cls: 'bg-secondary-container/50 text-secondary' },
  borrowed: { label: 'Đang cho mượn', dot: 'bg-primary', cls: 'bg-primary-fixed text-primary' },
  processing: { label: 'Đang xử lý', dot: 'bg-tertiary', cls: 'bg-tertiary-fixed-dim/40 text-tertiary-container' },
  lost: { label: 'Mất / Thất lạc', dot: 'bg-error', cls: 'bg-error-container text-error' },
};

export default function Section3({
  rows,
  loading,
  error,
  pagination,
  pageSize,
  selected,
  setSelected,
  onPageChange,
  onPageSizeChange,
  onReload,
  onViewHistory,
  onPrintBarcode,
  onEdit,
  onReportIssue,
  onDelete,
}) {
  const allChecked = rows.length > 0 && rows.every((r) => selected.includes(r.documentId));

  const toggleAll = (checked) => {
    if (checked) setSelected(rows.map((r) => r.documentId));
    else setSelected([]);
  };

  const toggleOne = (id) => {
    setSelected((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const formatDate = (d) => {
    if (!d) return '—';
    const dt = new Date(d);
    return Number.isNaN(dt.getTime()) ? d : dt.toLocaleDateString('vi-VN');
  };

  return (
    <div className="px-space-xl pb-space-lg space-y-3">
      {error && (
        <div role="alert" className="p-3 bg-error-container text-on-error-container rounded-sm flex items-center justify-between">
          <span>{error}</span>
          <button type="button" onClick={onReload} className="underline font-semibold">Thử lại</button>
        </div>
      )}

      <div className="bg-surface-container-lowest rounded-none shadow-sm overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-surface-container-low text-on-surface-variant font-label-sm text-label-sm uppercase tracking-wider">
              <th className="py-3 px-4 w-10 text-center">
                <input
                  className="rounded-sm accent-primary cursor-pointer w-4 h-4"
                  type="checkbox"
                  checked={allChecked}
                  onChange={(e) => toggleAll(e.target.checked)}
                />
              </th>
              <th className="py-3 px-4">Mã ĐKCB & Barcode</th>
              <th className="py-3 px-4">Đầu sách & Tác giả</th>
              <th className="py-3 px-4">ISBN</th>
              <th className="py-3 px-4">Vị trí kệ</th>
              <th className="py-3 px-4">Tình trạng vật lý</th>
              <th className="py-3 px-4">Trạng thái lưu thông</th>
              <th className="py-3 px-4">Ngày nhập</th>
              <th className="py-3 px-4 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-surface-container text-body-md text-on-surface">
            {loading && (
              <tr>
                <td colSpan={9} className="p-8 text-center text-on-surface-variant">
                  Đang tải danh sách bản sao…
                </td>
              </tr>
            )}
            {!loading && rows.length === 0 && (
              <tr>
                <td colSpan={9} className="p-8 text-center text-on-surface-variant">
                  Chưa có bản sao nào phù hợp bộ lọc.
                </td>
              </tr>
            )}
            {!loading && rows.map((copy) => {
              const cond = CONDITION_BADGES[copy.condition] || { label: copy.condition, cls: 'bg-surface-container text-on-surface' };
              const stat = STATUS_BADGES[copy.circulationStatus] || { label: copy.circulationStatus, dot: 'bg-outline', cls: 'bg-surface-container text-on-surface' };
              const checked = selected.includes(copy.documentId);

              return (
                <tr key={copy.documentId} className="hover:bg-surface-container-low/60 transition-colors">
                  <td className="py-3 px-4 text-center">
                    <input
                      className="rounded-sm accent-primary cursor-pointer w-4 h-4"
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleOne(copy.documentId)}
                    />
                  </td>
                  <td className="py-3 px-4">
                    <span className={`font-code-md text-code-md font-bold block ${copy.circulationStatus === 'lost' ? 'text-error' : 'text-primary'}`}>
                      {copy.accessionNo}
                    </span>
                    <span className="font-code-md text-xs text-on-surface-variant">{copy.barcode}</span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-headline-sm text-headline-sm font-semibold text-on-surface line-clamp-1">
                      {copy.book?.title || 'Chưa gắn đầu sách'}
                    </div>
                    <div className="font-body-sm text-body-sm text-on-surface-variant flex items-center gap-1 mt-0.5">
                      <span className="material-symbols-outlined text-[14px]">person</span>
                      <span>
                        {copy.book?.author || '—'}
                        {copy.book?.edition ? ` • Tái bản lần ${copy.book.edition}` : ''}
                      </span>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <span className="font-code-md text-code-md text-on-surface-variant bg-surface-container-low px-2 py-0.5 rounded-sm">
                      {copy.book?.isbn || '—'}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    {copy.shelf ? (
                      <>
                        <div className="flex items-center gap-1 font-code-md text-code-md text-on-surface font-semibold">
                          <span className="material-symbols-outlined text-[16px] text-primary">pin_drop</span>
                          <span>{copy.shelf.code}</span>
                        </div>
                        <span className="font-label-sm text-label-sm text-outline block">
                          {[copy.shelf.zone, copy.shelf.floor].filter(Boolean).join(' / ') || '—'}
                        </span>
                      </>
                    ) : (
                      <span className="text-outline text-sm">Chưa xếp kệ</span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-sm font-label-sm text-label-sm font-semibold ${cond.cls}`}>
                      {cond.label}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-sm font-label-sm text-label-sm font-bold ${stat.cls}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${stat.dot}`} />
                      {stat.label}
                    </span>
                    {copy.activeLoan && (
                      <span className="font-label-sm text-label-sm text-outline block mt-0.5">
                        ĐG: {copy.activeLoan.studentCode} · Hạn {formatDate(copy.activeLoan.dueDate)}
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 font-code-md text-code-md text-on-surface-variant whitespace-nowrap">
                    {formatDate(copy.importedAt)}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        className="p-1 text-on-surface-variant hover:text-primary rounded-sm transition-colors"
                        title="Lịch sử luân chuyển"
                        onClick={() => onViewHistory(copy)}
                      >
                        <span className="material-symbols-outlined text-[18px]">history</span>
                      </button>
                      <button
                        type="button"
                        className="p-1 text-on-surface-variant hover:text-tertiary rounded-sm transition-colors"
                        title="In nhãn Barcode"
                        onClick={() => onPrintBarcode(copy)}
                      >
                        <span className="material-symbols-outlined text-[18px]">barcode</span>
                      </button>
                      <button
                        type="button"
                        className="p-1 text-on-surface-variant hover:text-on-surface rounded-sm transition-colors"
                        title="Chỉnh sửa"
                        onClick={() => onEdit(copy)}
                      >
                        <span className="material-symbols-outlined text-[18px]">edit</span>
                      </button>
                      <button
                        type="button"
                        className="p-1 text-on-surface-variant hover:text-error rounded-sm transition-colors"
                        title={copy.circulationStatus === 'lost' ? 'Khôi phục trạng thái' : 'Báo hỏng / Xử lý'}
                        onClick={() => onReportIssue(copy)}
                      >
                        <span className="material-symbols-outlined text-[18px]">
                          {copy.circulationStatus === 'lost' ? 'restore' : 'warning'}
                        </span>
                      </button>
                      <button
                        type="button"
                        className="p-1 text-on-surface-variant hover:text-error rounded-sm transition-colors"
                        title="Xóa bản sao"
                        onClick={() => onDelete(copy)}
                      >
                        <span className="material-symbols-outlined text-[18px]">delete</span>
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        <div className="p-space-md bg-surface-container-lowest flex flex-col sm:flex-row items-center justify-between gap-3 border-t border-surface-container text-sm text-on-surface-variant">
          <div className="flex items-center gap-2">
            <span>Hiển thị</span>
            <select
              className="h-8 px-2 bg-surface-container-low rounded-sm text-on-surface cursor-pointer"
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
            >
              <option value={10}>10 / trang</option>
              <option value={25}>25 / trang</option>
              <option value={50}>50 / trang</option>
            </select>
            <span>
              Trang {pagination.page} / {pagination.pageCount} (Tổng {pagination.total} bản sao)
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              className="px-3 py-1 bg-surface-container-low rounded-sm hover:bg-surface-container disabled:opacity-50"
              disabled={pagination.page <= 1}
              onClick={() => onPageChange(pagination.page - 1)}
            >
              Trước
            </button>
            <button
              type="button"
              className="px-3 py-1 bg-surface-container-low rounded-sm hover:bg-surface-container disabled:opacity-50"
              disabled={pagination.page >= pagination.pageCount}
              onClick={() => onPageChange(pagination.page + 1)}
            >
              Sau
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

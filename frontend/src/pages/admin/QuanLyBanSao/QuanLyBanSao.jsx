export default function QuanLyBanSao({
  summary,
  filters,
  shelves,
  onFilterChange,
  onReset,
  onExportCsv,
  onPrintSelected,
  onOpenCreate,
}) {
  const total = summary.total || 0;
  const pct = (val) => (total ? `${((val / total) * 100).toFixed(1)}%` : '0%');

  return (
    <div className="px-space-xl pt-space-lg pb-space-md">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-space-sm mb-space-lg">
        <div>
          <div className="flex items-center gap-space-xs text-outline font-label-sm text-label-sm uppercase tracking-wider mb-1">
            <span>Biên mục & Quản trị vật lý</span>
            <span className="material-symbols-outlined text-[14px]">chevron_right</span>
            <span className="text-primary font-bold">Lưu hành tài liệu</span>
          </div>
          <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight">
            Quản lý bản sao lưu hành (Item Copies)
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-space-sm">
          <button
            type="button"
            className="flex items-center gap-1.5 px-space-md h-9 bg-surface-container-low text-on-surface font-label-md text-label-md rounded-sm hover:bg-surface-container transition-colors shadow-sm"
            onClick={onExportCsv}
          >
            <span className="material-symbols-outlined text-[18px] text-secondary">file_download</span>
            <span>Xuất kiểm kê CSV</span>
          </button>
          <button
            type="button"
            className="flex items-center gap-1.5 px-space-md h-9 bg-surface-container-high text-on-surface font-label-md text-label-md rounded-sm hover:bg-surface-variant transition-colors shadow-sm"
            onClick={onPrintSelected}
          >
            <span className="material-symbols-outlined text-[18px] text-tertiary">print</span>
            <span>In nhãn mã vạch</span>
          </button>
          <button
            type="button"
            className="flex items-center gap-1.5 px-space-md h-9 bg-primary text-on-primary font-label-md text-label-md rounded-sm hover:bg-primary-container transition-colors shadow-sm"
            onClick={onOpenCreate}
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            <span>Thêm bản sao</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-space-md mb-space-lg">
        <div className="bg-surface-container-lowest p-space-md rounded-md shadow-sm flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="font-label-sm text-label-sm text-outline uppercase tracking-wider block">Tổng số bản sao</span>
              <div className="font-headline-xl text-headline-xl font-bold text-on-surface mt-1">
                {total.toLocaleString('vi-VN')}
              </div>
            </div>
            <div className="w-10 h-10 rounded-sm bg-surface-container flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-[22px]">library_books</span>
            </div>
          </div>
          <div className="mt-space-sm text-on-surface-variant font-label-sm text-label-sm">
            Toàn bộ kho bản sao
          </div>
        </div>

        <div className="bg-surface-container-lowest p-space-md rounded-md shadow-sm flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="font-label-sm text-label-sm text-outline uppercase tracking-wider block">Trên kệ sẵn sàng</span>
              <div className="font-headline-xl text-headline-xl font-bold text-secondary mt-1">
                {summary.available.toLocaleString('vi-VN')}
              </div>
            </div>
            <div className="w-10 h-10 rounded-sm bg-secondary-container/30 flex items-center justify-center text-secondary">
              <span className="material-symbols-outlined text-[22px]">shelves</span>
            </div>
          </div>
          <div className="flex items-center justify-between mt-space-sm">
            <span className="text-on-surface-variant font-label-sm text-label-sm">Tỷ lệ sẵn sàng</span>
            <span className="text-secondary font-code-md text-code-md font-bold">{pct(summary.available)}</span>
          </div>
        </div>

        <div className="bg-surface-container-lowest p-space-md rounded-md shadow-sm flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="font-label-sm text-label-sm text-outline uppercase tracking-wider block">Đang cho mượn</span>
              <div className="font-headline-xl text-headline-xl font-bold text-primary mt-1">
                {summary.borrowed.toLocaleString('vi-VN')}
              </div>
            </div>
            <div className="w-10 h-10 rounded-sm bg-primary-fixed flex items-center justify-center text-primary">
              <span className="material-symbols-outlined text-[22px]">outbox</span>
            </div>
          </div>
          <div className="flex items-center justify-between mt-space-sm">
            <span className="text-on-surface-variant font-label-sm text-label-sm">Tải lưu thông</span>
            <span className="text-primary font-code-md text-code-md font-bold">{pct(summary.borrowed)}</span>
          </div>
        </div>

        <div className="bg-surface-container-lowest p-space-md rounded-md shadow-sm flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="font-label-sm text-label-sm text-outline uppercase tracking-wider block">Xử lý / Hư hỏng</span>
              <div className="font-headline-xl text-headline-xl font-bold text-tertiary mt-1">
                {summary.processing.toLocaleString('vi-VN')}
              </div>
            </div>
            <div className="w-10 h-10 rounded-sm bg-tertiary-fixed flex items-center justify-center text-tertiary">
              <span className="material-symbols-outlined text-[22px]">healing</span>
            </div>
          </div>
          <div className="mt-space-sm text-tertiary font-label-sm text-label-sm">
            {summary.damaged} bản hư hỏng vật lý
          </div>
        </div>

        <div className="bg-surface-container-lowest p-space-md rounded-md shadow-sm flex flex-col justify-between">
          <div className="flex items-start justify-between">
            <div>
              <span className="font-label-sm text-label-sm text-outline uppercase tracking-wider block">Mất / Thất lạc</span>
              <div className="font-headline-xl text-headline-xl font-bold text-error mt-1">
                {summary.lost.toLocaleString('vi-VN')}
              </div>
            </div>
            <div className="w-10 h-10 rounded-sm bg-error-container flex items-center justify-center text-error">
              <span className="material-symbols-outlined text-[22px]">rule_folder</span>
            </div>
          </div>
          <div className="flex items-center justify-between mt-space-sm">
            <span className="text-on-surface-variant font-label-sm text-label-sm">Tỷ lệ thất lạc</span>
            <span className="text-error font-code-md text-code-md font-bold">{pct(summary.lost)}</span>
          </div>
        </div>
      </div>

      <div className="bg-surface-container-lowest p-space-md rounded-md shadow-sm mb-space-md">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-space-sm">
          <div className="md:col-span-4 relative">
            <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-outline text-[18px]">search</span>
            <input
              className="w-full h-9 pl-9 pr-3 bg-surface-container-low text-on-surface font-body-sm text-body-sm rounded-sm focus:outline-none focus:bg-surface-container-lowest focus:ring-1 focus:ring-primary transition-all"
              placeholder="Tìm theo ĐKCB, Barcode, Tên sách, Tác giả, ISBN..."
              type="search"
              value={filters.q}
              onChange={(e) => onFilterChange('q', e.target.value)}
            />
          </div>
          <div className="md:col-span-3">
            <select
              className="w-full h-9 px-3 bg-surface-container-low text-on-surface font-body-sm text-body-sm rounded-sm focus:outline-none focus:ring-1 focus:ring-primary"
              value={filters.shelf}
              onChange={(e) => onFilterChange('shelf', e.target.value)}
            >
              <option value="">Tất cả vị trí kệ kho</option>
              {shelves.map((s) => (
                <option key={s.documentId} value={s.documentId}>
                  {s.code}{s.zone ? ` — ${s.zone}` : ''}{s.floor ? ` (${s.floor})` : ''}
                </option>
              ))}
            </select>
          </div>
          <div className="md:col-span-2">
            <select
              className="w-full h-9 px-3 bg-surface-container-low text-on-surface font-body-sm text-body-sm rounded-sm focus:outline-none focus:ring-1 focus:ring-primary"
              value={filters.condition}
              onChange={(e) => onFilterChange('condition', e.target.value)}
            >
              <option value="">Tình trạng vật lý</option>
              <option value="new">Mới</option>
              <option value="good">Tốt / Bình thường</option>
              <option value="worn">Cũ / Hao mòn</option>
              <option value="damaged">Hư hỏng</option>
            </select>
          </div>
          <div className="md:col-span-3 flex items-center gap-space-xs">
            <select
              className="w-full h-9 px-3 bg-surface-container-low text-on-surface font-body-sm text-body-sm rounded-sm focus:outline-none focus:ring-1 focus:ring-primary"
              value={filters.circulationStatus}
              onChange={(e) => onFilterChange('circulationStatus', e.target.value)}
            >
              <option value="">Trạng thái lưu thông</option>
              <option value="available">Sẵn sàng trên kệ</option>
              <option value="borrowed">Đang cho mượn</option>
              <option value="processing">Đang xử lý / Bảo trì</option>
              <option value="lost">Báo mất</option>
            </select>
            <button
              type="button"
              className="h-9 px-3 bg-surface-container text-on-surface-variant hover:text-on-surface rounded-sm flex items-center justify-center font-label-md text-label-md whitespace-nowrap"
              title="Xóa bộ lọc"
              onClick={onReset}
            >
              <span className="material-symbols-outlined text-[18px]">restart_alt</span>
            </button>
          </div>
        </div>

        <div className="mt-space-sm pt-space-xs flex flex-wrap items-center gap-space-sm font-label-sm text-label-sm text-outline">
          <span>Lọc nhanh:</span>
          <button
            type="button"
            className="px-2 py-0.5 rounded-sm bg-surface-container text-on-surface-variant hover:bg-surface-container-high transition-colors"
            onClick={() => onFilterChange('circulationStatus', 'available')}
          >
            Sẵn sàng trên kệ
          </button>
          <button
            type="button"
            className="px-2 py-0.5 rounded-sm bg-surface-container text-on-surface-variant hover:bg-surface-container-high transition-colors"
            onClick={() => onFilterChange('circulationStatus', 'borrowed')}
          >
            Đang cho mượn
          </button>
          <button
            type="button"
            className="px-2 py-0.5 rounded-sm bg-surface-container text-on-surface-variant hover:bg-surface-container-high transition-colors"
            onClick={() => onFilterChange('condition', 'damaged')}
          >
            Cần phục chế / Hư hỏng
          </button>
        </div>
      </div>
    </div>
  );
}

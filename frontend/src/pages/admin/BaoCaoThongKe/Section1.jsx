export default function Section1({ filters, setFilters, patronTypes, onPrint, onExport }) {
  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-space-md bg-surface-container-lowest p-space-md rounded-md shadow-sm">
      <div className="flex flex-wrap items-center gap-space-sm">
        <div className="flex items-center gap-space-xs text-on-surface-variant mr-space-xs">
          <span className="material-symbols-outlined text-[20px] text-primary">analytics</span>
          <span className="font-headline-sm text-headline-sm text-on-surface font-bold">Báo cáo & Thống kê</span>
        </div>
        <div className="h-5 w-px bg-surface-container mx-space-xs hidden sm:block" />

        <div className="flex items-center gap-space-xs">
          <label className="font-label-sm text-label-sm text-on-surface-variant uppercase tracking-wider font-semibold">
            Kỳ báo cáo:
          </label>
          <select
            className="bg-surface-container-low text-on-surface font-body-md text-body-md px-3 py-1.5 rounded-sm focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer shadow-sm"
            value={filters.range}
            onChange={(e) => setFilters((f) => ({ ...f, range: e.target.value }))}
          >
            <option value="month">Tháng hiện tại</option>
            <option value="quarter">90 ngày gần nhất</option>
            <option value="year">Năm hiện tại</option>
            <option value="all">Toàn thời gian</option>
            <option value="custom">Tùy chọn khoảng ngày</option>
          </select>
        </div>

        {filters.range === 'custom' && (
          <div className="flex items-center gap-2">
            <input
              type="date"
              className="bg-surface-container-low text-on-surface px-2.5 py-1.5 rounded-sm text-sm"
              value={filters.from}
              onChange={(e) => setFilters((f) => ({ ...f, from: e.target.value }))}
            />
            <span className="text-on-surface-variant">→</span>
            <input
              type="date"
              className="bg-surface-container-low text-on-surface px-2.5 py-1.5 rounded-sm text-sm"
              value={filters.to}
              onChange={(e) => setFilters((f) => ({ ...f, to: e.target.value }))}
            />
          </div>
        )}

        <div className="flex items-center gap-space-xs">
          <select
            className="bg-surface-container-low text-on-surface font-body-md text-body-md px-3 py-1.5 rounded-sm focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer shadow-sm"
            value={filters.patronType}
            onChange={(e) => setFilters((f) => ({ ...f, patronType: e.target.value }))}
          >
            <option value="">Tất cả nhóm độc giả</option>
            {patronTypes.map((pt) => (
              <option key={pt.documentId} value={pt.documentId}>{pt.name}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="flex items-center gap-space-sm self-end lg:self-auto">
        <button
          type="button"
          className="flex items-center gap-space-xs px-3 py-1.5 bg-surface-container-lowest hover:bg-surface-container text-on-surface font-label-md text-label-md rounded-sm transition-colors shadow-sm"
          title="In trực tiếp báo cáo"
          onClick={onPrint}
        >
          <span className="material-symbols-outlined text-[18px] text-on-surface-variant">print</span>
          <span>In báo cáo</span>
        </button>
        <button
          type="button"
          className="flex items-center gap-space-xs px-3.5 py-1.5 bg-primary-container hover:bg-primary text-on-primary font-label-md text-label-md rounded-sm shadow-sm transition-colors"
          onClick={onExport}
        >
          <span className="material-symbols-outlined text-[18px]">file_download</span>
          <span>Xuất báo cáo CSV</span>
        </button>
      </div>
    </div>
  );
}

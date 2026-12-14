export default function BangDieuKhienThu({ today, syncing, onExport, onSync }) {
  const displayDate = today
    ? new Date(`${today}T00:00:00`).toLocaleDateString('vi-VN')
    : new Date().toLocaleDateString('vi-VN');

  return (
    <div className="flex flex-col md:flex-row md:items-end justify-between gap-space-md">
      <div>
        <nav className="flex items-center gap-space-xs text-on-surface-variant font-label-sm text-label-sm mb-1">
          <span className="flex items-center gap-1">
            <span className="material-symbols-outlined text-[15px]">home</span>
            Trang chủ
          </span>
          <span>/</span>
          <span className="text-on-surface font-semibold">Tổng quan quản trị thư viện</span>
        </nav>
        <div className="flex items-center gap-space-sm">
          <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight">
            Bảng điều khiển Thư viện
          </h1>
          <span className="bg-secondary-fixed text-on-secondary-fixed font-code-md text-code-md px-2 py-0.5 rounded-sm font-semibold flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-pulse" />
            TRỰC TUYẾN
          </span>
        </div>
      </div>

      <div className="flex items-center gap-space-sm">
        <div className="flex items-center bg-surface-container-lowest px-3 py-1.5 rounded-sm shadow-sm text-on-surface-variant font-body-sm text-body-sm">
          <span className="material-symbols-outlined text-[16px] mr-1.5 text-outline">calendar_today</span>
          Hôm nay: <span className="font-semibold text-on-surface ml-1">{displayDate}</span>
        </div>
        <button
          type="button"
          className="bg-surface-container-lowest hover:bg-surface-container-low text-on-surface px-3 py-1.5 rounded-sm shadow-sm font-label-md text-label-md flex items-center gap-1.5 transition-colors"
          onClick={onExport}
        >
          <span className="material-symbols-outlined text-[16px] text-primary">download</span>
          Xuất báo cáo
        </button>
        <button
          type="button"
          disabled={syncing}
          className="bg-primary-container hover:bg-primary text-on-primary px-3.5 py-1.5 rounded-sm shadow-sm font-label-md text-label-md flex items-center gap-1.5 transition-colors disabled:opacity-50"
          onClick={onSync}
        >
          <span className={`material-symbols-outlined text-[16px] ${syncing ? 'animate-spin' : ''}`}>sync</span>
          {syncing ? 'Đang đồng bộ…' : 'Đồng bộ dữ liệu'}
        </button>
      </div>
    </div>
  );
}

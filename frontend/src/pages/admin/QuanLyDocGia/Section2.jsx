const num = (v) => new Intl.NumberFormat('vi-VN').format(Number(v || 0));

export default function Section2({ stats, loading, onSelectFilter }) {
  const total = stats?.total || 0;
  const active = stats?.active || 0;
  const blockedTotal = (stats?.locked || 0) + (stats?.expired || 0);
  const pct = (part) => (total > 0 ? `${((part / total) * 100).toFixed(1)}%` : '0%');
  const val = (v) => (loading && !stats ? '—' : num(v));

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-space-md">
      <button
        type="button"
        onClick={() => onSelectFilter?.('')}
        className="text-left bg-surface-container-lowest rounded-sm p-space-md shadow-sm flex items-start justify-between relative overflow-hidden hover:shadow-md transition-shadow cursor-pointer"
      >
        <div className="space-y-1">
          <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant font-semibold">
            Tổng số độc giả
          </span>
          <div className="flex items-baseline gap-2">
            <span className="font-headline-xl text-headline-xl text-on-surface font-bold">{val(total)}</span>
            <span className="font-label-sm text-label-sm text-secondary font-medium">
              +{num(stats?.newThisMonth)} tháng này
            </span>
          </div>
          <p className="font-body-sm text-body-sm text-on-surface-variant">Toàn bộ sinh viên và CB-GV</p>
        </div>
        <div className="w-10 h-10 bg-surface-container flex items-center justify-center rounded-sm text-primary shrink-0">
          <span className="material-symbols-outlined text-[24px]">group</span>
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-primary/30" />
      </button>

      <button
        type="button"
        onClick={() => onSelectFilter?.('active')}
        className="text-left bg-surface-container-lowest rounded-sm p-space-md shadow-sm flex items-start justify-between relative overflow-hidden hover:shadow-md transition-shadow cursor-pointer"
      >
        <div className="space-y-1">
          <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant font-semibold">
            Đang hoạt động
          </span>
          <div className="flex items-baseline gap-2">
            <span className="font-headline-xl text-headline-xl text-secondary font-bold">{val(active)}</span>
            <span className="font-label-sm text-label-sm text-secondary font-medium">{pct(active)}</span>
          </div>
          <p className="font-body-sm text-body-sm text-on-surface-variant">Thẻ đủ điều kiện lưu thông sách</p>
        </div>
        <div className="w-10 h-10 bg-secondary-container/30 flex items-center justify-center rounded-sm text-secondary shrink-0">
          <span className="material-symbols-outlined text-[24px]">check_circle</span>
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-secondary/40" />
      </button>

      <button
        type="button"
        onClick={() => onSelectFilter?.('locked')}
        className="text-left bg-surface-container-lowest rounded-sm p-space-md shadow-sm flex items-start justify-between relative overflow-hidden hover:shadow-md transition-shadow cursor-pointer"
      >
        <div className="space-y-1">
          <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant font-semibold">
            Thẻ bị khóa / Hết hạn
          </span>
          <div className="flex items-baseline gap-2">
            <span className="font-headline-xl text-headline-xl text-error font-bold">{val(blockedTotal)}</span>
            <span className="font-label-sm text-label-sm text-error font-medium">{pct(blockedTotal)}</span>
          </div>
          <p className="font-body-sm text-body-sm text-on-surface-variant">
            Khóa: {num(stats?.locked)} · Hết hạn: {num(stats?.expired)}
          </p>
        </div>
        <div className="w-10 h-10 bg-error-container/40 flex items-center justify-center rounded-sm text-error shrink-0">
          <span className="material-symbols-outlined text-[24px]">block</span>
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-error/40" />
      </button>

      <button
        type="button"
        onClick={() => onSelectFilter?.('overdue')}
        className="text-left bg-surface-container-lowest rounded-sm p-space-md shadow-sm flex items-start justify-between relative overflow-hidden hover:shadow-md transition-shadow cursor-pointer"
      >
        <div className="space-y-1">
          <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant font-semibold">
            Đang có sách quá hạn
          </span>
          <div className="flex items-baseline gap-2">
            <span className="font-headline-xl text-headline-xl text-tertiary font-bold">
              {val(stats?.overduePatrons)}
            </span>
            <span className="font-label-sm text-label-sm text-tertiary font-medium">độc giả</span>
          </div>
          <p className="font-body-sm text-body-sm text-on-surface-variant">
            Tổng {num(stats?.overdueItems)} bản tài liệu trễ hạn
          </p>
        </div>
        <div className="w-10 h-10 bg-tertiary-fixed flex items-center justify-center rounded-sm text-tertiary shrink-0">
          <span className="material-symbols-outlined text-[24px]">alarm_on</span>
        </div>
        <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-tertiary/40" />
      </button>
    </div>
  );
}

export default function Section2({ kpis = {} }) {
  const fmt = (n) => Number(n || 0).toLocaleString('vi-VN');

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-space-md">
      <div className="bg-surface-container-lowest p-space-lg rounded-md shadow-sm flex flex-col justify-between relative overflow-hidden">
        <div>
          <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline font-semibold">Tổng lượt mượn</span>
          <div className="font-headline-xl text-headline-xl text-on-surface tracking-tight mt-1">{fmt(kpis.totalBorrowed)}</div>
        </div>
        <div className="mt-space-md flex items-center justify-between text-body-sm pt-space-xs">
          <span className="text-secondary font-medium flex items-center gap-1">
            <span className="material-symbols-outlined text-[16px]">output</span>
            Ghi nhận trong kỳ
          </span>
        </div>
      </div>

      <div className="bg-surface-container-lowest p-space-lg rounded-md shadow-sm flex flex-col justify-between relative overflow-hidden">
        <div>
          <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline font-semibold">Tổng lượt trả</span>
          <div className="font-headline-xl text-headline-xl text-on-surface tracking-tight mt-1">{fmt(kpis.totalReturned)}</div>
        </div>
        <div className="mt-space-md flex items-center justify-between text-body-sm pt-space-xs">
          <div className="flex items-center text-secondary font-medium">
            <span className="material-symbols-outlined text-[16px] mr-0.5">check_circle</span>
            <span>{kpis.onTimeRate ?? 0}%</span>
          </div>
          <span className="text-on-surface-variant">trả đúng hạn</span>
        </div>
      </div>

      <div className="bg-surface-container-lowest p-space-lg rounded-md shadow-sm flex flex-col justify-between relative overflow-hidden">
        <div>
          <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline font-semibold">Sách trễ hạn tích lũy</span>
          <div className="font-headline-xl text-headline-xl text-error tracking-tight mt-1">
            {fmt(kpis.overdueTotal)} <span className="font-headline-sm text-on-surface font-normal">cuốn</span>
          </div>
        </div>
        <div className="mt-space-md flex items-center justify-between text-body-sm pt-space-xs">
          <span className="px-1.5 py-0.5 bg-secondary-container/40 text-on-secondary-container font-label-sm rounded-sm">
            Đã thu hồi: {fmt(kpis.overdueRecovered)} cuốn
          </span>
          <span className="text-error font-medium">Còn {fmt(kpis.overdueActive)} chưa trả</span>
        </div>
      </div>

      <div className="bg-surface-container-lowest p-space-lg rounded-md shadow-sm flex flex-col justify-between relative overflow-hidden">
        <div>
          <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline font-semibold">Tổng tiền phạt đã thu</span>
          <div className="font-headline-xl text-headline-xl text-on-surface tracking-tight mt-1">
            {fmt(kpis.collectedFines)} <span className="font-headline-sm font-normal text-outline">₫</span>
          </div>
        </div>
        <div className="mt-space-md flex items-center justify-between text-body-sm pt-space-xs">
          <span className="text-secondary font-medium">Đã thanh toán tại quầy</span>
          <span className="text-on-surface-variant">Theo kỳ báo cáo</span>
        </div>
      </div>
    </div>
  );
}

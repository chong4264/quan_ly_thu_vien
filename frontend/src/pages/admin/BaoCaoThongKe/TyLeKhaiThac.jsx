const RING_COLORS = ['#4f46e5', '#006c49', '#a44100', '#6366f1', '#64748b'];
const BG_CLASSES = ['bg-primary-container', 'bg-secondary', 'bg-tertiary-container', 'bg-primary', 'bg-outline'];

export default function TyLeKhaiThac({ totalBorrowed, patronTypeBreakdown, peakHours }) {
  const circumference = 2 * Math.PI * 14; // ~87.96
  const segments = [];
  let offset = 0;
  for (const pt of patronTypeBreakdown) {
    const len = (pt.percentage / 100) * circumference;
    segments.push({ pt, len, dashOffset: -offset });
    offset += len;
  }

  const topSlot = [...peakHours].sort((a, b) => b.count - a.count)[0];

  return (
    <div className="grid grid-cols-1 md:grid-cols-12 gap-space-lg">
      <div className="md:col-span-5 bg-surface-container-lowest p-space-lg rounded-md shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between pb-space-sm">
            <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold">
              Tỷ lệ khai thác theo nhóm độc giả
            </h3>
            <span className="material-symbols-outlined text-outline text-[20px]">school</span>
          </div>
          <p className="font-body-sm text-body-sm text-on-surface-variant mb-space-md">
            Phân bổ lượt mượn theo từng đối tượng độc giả trong kỳ báo cáo
          </p>

          <div className="flex items-center justify-center my-space-md">
            <div className="relative w-40 h-40">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 36 36">
                <circle cx="18" cy="18" fill="transparent" r="14" stroke="#e7eeff" strokeWidth="4.5" />
                {segments.map(({ pt, len, dashOffset }, idx) => {
                  const dashArray = `${len} ${circumference - len}`;
                  return (
                    <circle
                      key={pt.name}
                      cx="18"
                      cy="18"
                      fill="transparent"
                      r="14"
                      stroke={RING_COLORS[idx % RING_COLORS.length]}
                      strokeDasharray={dashArray}
                      strokeDashoffset={dashOffset}
                      strokeWidth="4.5"
                    />
                  );
                })}
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="font-headline-sm text-headline-sm font-bold text-on-surface">
                  {totalBorrowed.toLocaleString('vi-VN')}
                </span>
                <span className="font-label-sm text-label-sm text-outline">Lượt mượn</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-center pt-space-xs">
            {patronTypeBreakdown.map((pt, idx) => (
              <div key={pt.name} className="bg-surface-container-low p-2 rounded-sm">
                <div className={`w-2.5 h-2.5 rounded-sm mx-auto mb-1 ${BG_CLASSES[idx % BG_CLASSES.length]}`} />
                <div className="font-label-sm text-label-sm text-on-surface-variant truncate" title={pt.name}>
                  {pt.name}
                </div>
                <div className="font-headline-sm text-headline-sm font-bold text-on-surface">{pt.percentage}%</div>
                <div className="text-[11px] text-outline">{pt.count} lượt</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="md:col-span-7 bg-surface-container-lowest p-space-lg rounded-md shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between pb-space-sm">
            <h3 className="font-headline-sm text-headline-sm text-on-surface font-bold">
              Khung giờ giao dịch cao điểm trong ngày
            </h3>
            <span className="material-symbols-outlined text-outline text-[20px]">schedule</span>
          </div>
          <p className="font-body-sm text-body-sm text-on-surface-variant mb-space-md">
            Thống kê tổng hợp theo thời điểm tạo phiếu mượn và biên nhận trả sách
          </p>

          <div className="space-y-space-sm">
            {peakHours.map((slot) => {
              const isPeak = topSlot && topSlot.count > 0 && slot.label === topSlot.label;
              return (
                <div key={slot.label} className="flex items-center gap-space-sm">
                  <span className={`w-24 font-code-md text-code-md shrink-0 ${isPeak ? 'text-primary font-bold' : 'text-on-surface-variant'}`}>
                    {slot.label}
                  </span>
                  <div className="flex-1 bg-surface-container h-6 rounded-sm overflow-hidden flex items-center relative">
                    <div
                      className={`${isPeak ? 'bg-primary-container' : 'bg-primary/45'} h-full rounded-sm transition-all`}
                      style={{ width: `${slot.pct}%` }}
                    />
                    <span className={`font-label-sm text-label-sm px-2 absolute left-0 ${isPeak ? 'font-semibold text-on-surface' : 'text-on-surface'}`}>
                      {slot.desc} ({slot.count} giao dịch)
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-space-md pt-space-sm border-t border-surface-container flex items-center justify-between text-body-sm text-on-surface-variant">
          <div className="flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[18px] text-secondary">tips_and_updates</span>
            <span>
              {topSlot && topSlot.count > 0
                ? <>Khung giờ cao điểm nhất là <strong>{topSlot.label}</strong> với {topSlot.count} lượt giao dịch.</>
                : 'Chưa phát sinh đủ giao dịch trong các khung giờ hành chính.'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

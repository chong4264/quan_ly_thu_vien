import { Link } from 'react-router-dom';

const CAT_BAR_COLORS = ['bg-primary', 'bg-primary-container', 'bg-secondary', 'bg-surface-tint', 'bg-outline'];

export default function XuHuongMuonTra({
  monthlyTrend,
  topCategories,
  totalCategories,
  inventoryBreakdown,
}) {
  const maxVal = Math.max(
    1,
    ...monthlyTrend.flatMap((m) => [m.borrowed || 0, m.returned || 0, m.overdue || 0])
  );
  const chartH = 185;
  const barX = (idx) => 35 + idx * 96;
  const hFor = (val) => Math.round(((val || 0) / maxVal) * chartH);
  const yFor = (val) => 195 - hFor(val);

  const overduePoints = monthlyTrend
    .map((m, idx) => `${barX(idx) + 24},${yFor(m.overdue)}`)
    .join(' ');

  const peakMonth = [...monthlyTrend].sort((a, b) => b.borrowed - a.borrowed)[0];

  const availPct = inventoryBreakdown.availablePct ?? 0;
  const borrowPct = inventoryBreakdown.borrowedPct ?? 0;
  const otherPct = inventoryBreakdown.otherPct ?? 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg">
      <div className="lg:col-span-7 bg-surface-container-lowest p-space-md rounded-sm shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">
                Xu hướng Mượn & Trả tài liệu
              </h2>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                Thống kê lưu thông 6 tháng gần nhất từ dữ liệu thực tế
              </p>
            </div>
            <div className="flex items-center gap-space-md font-label-sm text-label-sm">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 bg-primary-container rounded-sm inline-block" />
                <span className="text-on-surface-variant font-medium">Lượt mượn</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 bg-secondary rounded-sm inline-block" />
                <span className="text-on-surface-variant font-medium">Lượt trả</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-error inline-block" />
                <span className="text-on-surface-variant font-medium">Quá hạn</span>
              </div>
            </div>
          </div>

          <div className="w-full h-64 relative flex items-end pt-4 pb-6 px-2">
            <svg className="w-full h-full overflow-visible" preserveAspectRatio="none" viewBox="0 0 600 205">
              {[0, 50, 100, 150].map((y) => (
                <line key={y} className="text-surface-container" stroke="currentColor" strokeDasharray="3,3" x1="0" x2="600" y1={y} y2={y} />
              ))}
              <line className="text-outline-variant" stroke="currentColor" strokeWidth="1.5" x1="0" x2="600" y1="195" y2="195" />

              {monthlyTrend.map((m, idx) => {
                const x = barX(idx);
                const bh = hFor(m.borrowed);
                const rh = hFor(m.returned);
                return (
                  <g key={m.key}>
                    <rect className="fill-primary-container transition-all hover:opacity-80" height={bh} rx="1" width="22" x={x} y={195 - bh}>
                      <title>{`${m.label}: ${m.borrowed} lượt mượn`}</title>
                    </rect>
                    <rect className="fill-secondary transition-all hover:opacity-80" height={rh} rx="1" width="22" x={x + 26} y={195 - rh}>
                      <title>{`${m.label}: ${m.returned} lượt trả`}</title>
                    </rect>
                  </g>
                );
              })}

              {monthlyTrend.length > 0 && (
                <>
                  <polyline className="text-error" fill="none" points={overduePoints} stroke="currentColor" strokeWidth="2.5" />
                  {monthlyTrend.map((m, idx) => (
                    <circle key={m.key} className="fill-surface stroke-error" cx={barX(idx) + 24} cy={yFor(m.overdue)} r="3.5" strokeWidth="2">
                      <title>{`${m.label}: ${m.overdue} quá hạn`}</title>
                    </circle>
                  ))}
                </>
              )}
            </svg>

            <div className="absolute inset-x-2 bottom-0 flex justify-between font-code-md text-code-md text-on-surface-variant font-medium pt-2">
              {monthlyTrend.map((m, idx) => (
                <span key={m.key} className={`w-20 text-center ${idx === monthlyTrend.length - 1 ? 'font-bold text-primary' : ''}`}>
                  {m.shortLabel}
                </span>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between pt-3 text-on-surface-variant font-body-sm text-body-sm bg-surface-container-low px-3 py-2 rounded-sm mt-2">
          <span className="flex items-center gap-1">
            <span className="material-symbols-outlined text-[16px] text-primary">insights</span>
            {peakMonth
              ? <>Cao điểm 6 tháng gần nhất: <strong>{peakMonth.label}</strong> ({peakMonth.borrowed} lượt mượn).</>
              : 'Chưa có dữ liệu lưu thông trong 6 tháng gần nhất.'}
          </span>
          <Link to="/bao-cao-thong-ke" className="font-label-md text-label-md text-primary font-semibold hover:underline">
            Báo cáo chi tiết →
          </Link>
        </div>
      </div>

      <div className="lg:col-span-3 bg-surface-container-lowest p-space-md rounded-sm shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">Top 5 thể loại hot</h2>
            <span className="font-label-sm text-label-sm text-outline font-semibold uppercase">Lượt mượn</span>
          </div>
          <p className="font-body-sm text-body-sm text-on-surface-variant mb-4">Các chủ đề được mượn nhiều nhất</p>

          <div className="space-y-3.5">
            {topCategories.length === 0 && (
              <p className="text-sm text-on-surface-variant">Chưa có lượt mượn nào.</p>
            )}
            {topCategories.map((cat, idx) => (
              <div key={cat.name}>
                <div className="flex items-center justify-between font-label-md text-label-md mb-1">
                  <span className="text-on-surface font-medium truncate flex items-center gap-1.5">
                    <span className={`font-code-md text-code-md w-4 font-bold ${idx === 0 ? 'text-primary' : 'text-outline'}`}>
                      #{idx + 1}
                    </span>
                    <span className="truncate">{cat.name}</span>
                  </span>
                  <span className="font-code-md text-code-md font-bold text-on-surface">{cat.count}</span>
                </div>
                <div className="w-full h-2 bg-surface-container rounded-sm overflow-hidden">
                  <div className={`h-full rounded-sm ${CAT_BAR_COLORS[idx] || 'bg-outline'}`} style={{ width: `${cat.percentage}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="pt-3 font-body-sm text-body-sm text-on-surface-variant flex items-center justify-between mt-4">
          <span>Tổng thể loại: <strong>{totalCategories} danh mục</strong></span>
          <Link to="/quan-ly-the-loai" className="text-primary font-label-md text-label-md font-semibold hover:underline">
            Quản lý
          </Link>
        </div>
      </div>

      <div className="lg:col-span-2 bg-surface-container-lowest p-space-md rounded-sm shadow-sm flex flex-col justify-between">
        <div>
          <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold mb-1">Tỷ lệ kho sách</h2>
          <p className="font-body-sm text-body-sm text-on-surface-variant mb-4">Hiện trạng phân bổ bản sao</p>

          <div className="relative flex items-center justify-center my-3">
            <svg className="w-36 h-36 transform -rotate-90" viewBox="0 0 36 36">
              <path
                className="text-surface-container"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                fill="none"
                stroke="currentColor"
                strokeWidth="4.5"
              />
              <path
                className="text-secondary stroke-current"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                fill="none"
                strokeDasharray={`${availPct}, 100`}
                strokeLinecap="butt"
                strokeWidth="4.5"
              />
              <path
                className="text-primary-container stroke-current"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                fill="none"
                strokeDasharray={`${borrowPct}, 100`}
                strokeDashoffset={`-${availPct}`}
                strokeLinecap="butt"
                strokeWidth="4.5"
              />
              <path
                className="text-error stroke-current"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                fill="none"
                strokeDasharray={`${otherPct}, 100`}
                strokeDashoffset={`-${availPct + borrowPct}`}
                strokeLinecap="butt"
                strokeWidth="4.5"
              />
            </svg>
            <div className="absolute flex flex-col items-center justify-center text-center">
              <span className="font-headline-lg text-headline-lg font-bold text-on-surface">{Math.round(availPct)}%</span>
              <span className="font-label-sm text-label-sm text-outline font-semibold">TRÊN KỆ</span>
            </div>
          </div>

          <div className="space-y-2 mt-4 text-on-surface font-body-sm text-body-sm">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-secondary rounded-sm" />
                Trên kệ sẵn sàng
              </span>
              <span className="font-code-md text-code-md font-bold">{availPct}%</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-primary-container rounded-sm" />
                Đang mượn ngoài
              </span>
              <span className="font-code-md text-code-md font-bold">{borrowPct}%</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-error rounded-sm" />
                Hỏng / Mất / Xử lý
              </span>
              <span className="font-code-md text-code-md font-bold text-error">{otherPct}%</span>
            </div>
          </div>
        </div>

        <Link
          to="/quan-ly-ban-sao"
          className="pt-3 font-label-sm text-label-sm text-primary font-semibold hover:underline text-center block mt-2"
        >
          Quản lý kho bản sao →
        </Link>
      </div>
    </div>
  );
}

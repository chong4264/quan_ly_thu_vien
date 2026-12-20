import { Link } from 'react-router-dom';

const BAR_COLORS = ['bg-primary', 'bg-primary-container', 'bg-secondary', 'bg-surface-tint', 'bg-outline'];
const num = (v) => new Intl.NumberFormat('vi-VN').format(Number(v || 0));

export default function XuHuongMuonTra({ monthlyTrend, topCategories, inventoryDistribution, loading }) {
  const months = monthlyTrend?.months || [];
  const maxVal = Math.max(1, ...months.flatMap((m) => [m.loans || 0, m.returns || 0, m.overdue || 0]));
  const peak = monthlyTrend?.peakMonth;
  const chartHeight = 190;
  const baseline = 195;

  const polylinePoints = months
    .map((m, idx) => {
      const x = 49 + idx * 100;
      const y = baseline - Math.round(((m.overdue || 0) / maxVal) * chartHeight);
      return `${x},${y}`;
    })
    .join(' ');

  const catItems = topCategories?.items || [];
  const topCatMax = Math.max(1, catItems[0]?.count || 1);

  const dist = inventoryDistribution || {
    total: 0,
    available: { count: 0, percent: 0 },
    borrowed: { count: 0, percent: 0 },
    issue: { count: 0, percent: 0 },
  };
  const availPct = dist.available?.percent || 0;
  const borrowPct = dist.borrowed?.percent || 0;
  const issuePct = dist.issue?.percent || 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-space-lg">
      <div className="lg:col-span-7 bg-surface-container-lowest p-space-md rounded-sm shadow-sm flex flex-col justify-between">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">Xu hướng Mượn & Trả tài liệu</h2>
            <p className="font-body-sm text-body-sm text-on-surface-variant">
              Thống kê lưu thông 6 tháng gần nhất{months.length ? ` (${months[0].label} - ${months[months.length - 1].label})` : ''}
            </p>
          </div>
          <div className="flex items-center gap-space-md font-label-sm text-label-sm">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 bg-primary-container rounded-sm inline-block" />
              <span className="text-on-surface-variant font-medium">Lượt mượn</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 bg-secondary-fixed-dim rounded-sm inline-block" />
              <span className="text-on-surface-variant font-medium">Lượt trả</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-0.5 bg-error inline-block" />
              <span className="text-on-surface-variant font-medium">Quá hạn</span>
            </div>
          </div>
        </div>

        <div className="w-full h-64 relative flex items-end pt-4 pb-6 px-2">
          {loading ? (
            <div className="w-full h-full flex items-center justify-center text-sm text-on-surface-variant">Đang tải biểu đồ...</div>
          ) : (
            <>
              <svg className="w-full h-full overflow-visible" preserveAspectRatio="none" viewBox="0 0 600 200">
                <line className="text-surface-container" stroke="currentColor" strokeDasharray="3,3" x1="0" x2="600" y1="0" y2="0" />
                <line className="text-surface-container" stroke="currentColor" strokeDasharray="3,3" x1="0" x2="600" y1="50" y2="50" />
                <line className="text-surface-container" stroke="currentColor" strokeDasharray="3,3" x1="0" x2="600" y1="100" y2="100" />
                <line className="text-surface-container" stroke="currentColor" strokeDasharray="3,3" x1="0" x2="600" y1="150" y2="150" />
                <line className="text-outline-variant" stroke="currentColor" strokeWidth="1.5" x1="0" x2="600" y1="195" y2="195" />

                {months.map((m, idx) => {
                  const baseX = 25 + idx * 100;
                  const loanH = Math.max(m.loans > 0 ? 4 : 0, Math.round((m.loans / maxVal) * chartHeight));
                  const retH = Math.max(m.returns > 0 ? 4 : 0, Math.round((m.returns / maxVal) * chartHeight));
                  return (
                    <g key={m.key}>
                      <rect className="fill-primary-container transition-all hover:opacity-80" height={loanH} rx="1" width="22" x={baseX} y={baseline - loanH}>
                        <title>{`${m.label}: ${num(m.loans)} lượt mượn`}</title>
                      </rect>
                      <rect className="fill-secondary transition-all hover:opacity-80" height={retH} rx="1" width="22" x={baseX + 26} y={baseline - retH}>
                        <title>{`${m.label}: ${num(m.returns)} lượt trả`}</title>
                      </rect>
                    </g>
                  );
                })}

                {months.length > 0 && (
                  <>
                    <polyline className="text-error" fill="none" points={polylinePoints} stroke="currentColor" strokeWidth="2.5" />
                    {months.map((m, idx) => {
                      const cx = 49 + idx * 100;
                      const cy = baseline - Math.round(((m.overdue || 0) / maxVal) * chartHeight);
                      return (
                        <circle key={m.key} className="fill-surface stroke-error" cx={cx} cy={cy} r="3.5" strokeWidth="2">
                          <title>{`${m.label}: ${num(m.overdue)} lượt quá hạn`}</title>
                        </circle>
                      );
                    })}
                  </>
                )}
              </svg>

              <div className="absolute inset-x-2 bottom-0 flex justify-between font-code-md text-code-md text-on-surface-variant font-medium pt-2">
                {months.map((m, idx) => (
                  <span key={m.key} className={`w-20 text-center ${idx === months.length - 1 ? 'font-bold text-primary' : ''}`}>
                    {m.label}
                  </span>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 pt-3 text-on-surface-variant font-body-sm text-body-sm bg-surface-container-low px-3 py-2 rounded-sm mt-2">
          <span className="flex items-center gap-1">
            <span className="material-symbols-outlined text-[16px] text-primary">insights</span>
            {peak && peak.loans > 0 ? (
              <span>
                Đỉnh điểm mượn sách trong 6 tháng rơi vào <strong>{peak.label}</strong> với {num(peak.loans)} lượt mượn.
              </span>
            ) : (
              <span>Chưa phát sinh lượt mượn trong 6 tháng gần nhất.</span>
            )}
          </span>
          <Link to="/bao-cao-thong-ke" className="font-label-md text-label-md text-primary font-semibold hover:underline whitespace-nowrap">
            Chi tiết báo cáo →
          </Link>
        </div>
      </div>

      <div className="lg:col-span-3 bg-surface-container-lowest p-space-md rounded-sm shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">Top 5 thể loại hot</h2>
            <span className="font-label-sm text-label-sm text-outline font-semibold uppercase">Lượt mượn</span>
          </div>
          <p className="font-body-sm text-body-sm text-on-surface-variant mb-4">Các chủ đề độc giả quan tâm nhất</p>

          <div className="space-y-3.5">
            {catItems.length === 0 ? (
              <p className="text-sm text-on-surface-variant py-6 text-center">Chưa có dữ liệu mượn theo thể loại.</p>
            ) : (
              catItems.map((cat, idx) => {
                const widthPct = Math.max(8, Math.round((cat.count / topCatMax) * 100));
                return (
                  <div key={cat.documentId}>
                    <div className="flex items-center justify-between font-label-md text-label-md mb-1 gap-2">
                      <span className="text-on-surface font-medium truncate flex items-center gap-1.5">
                        <span className={`font-code-md text-code-md w-4 font-bold ${idx === 0 ? 'text-primary' : 'text-outline'}`}>
                          #{idx + 1}
                        </span>
                        <span className="truncate">{cat.name}</span>
                      </span>
                      <span className="font-code-md text-code-md font-bold text-on-surface shrink-0">{num(cat.count)}</span>
                    </div>
                    <div className="w-full h-2 bg-surface-container rounded-sm overflow-hidden">
                      <div className={`h-full ${BAR_COLORS[idx] || 'bg-outline'} rounded-sm`} style={{ width: `${widthPct}%` }} />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        <div className="pt-3 font-body-sm text-body-sm text-on-surface-variant flex items-center justify-between border-t border-surface-container mt-4">
          <span>
            Tổng thể loại: <strong>{num(topCategories?.totalCategories)} danh mục</strong>
          </span>
          <Link to="/quan-ly-the-loai" className="text-primary font-label-md text-label-md font-semibold hover:underline">
            Quản lý
          </Link>
        </div>
      </div>

      <div className="lg:col-span-2 bg-surface-container-lowest p-space-md rounded-sm shadow-sm flex flex-col justify-between">
        <div>
          <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold mb-1">Tỷ lệ kho sách</h2>
          <p className="font-body-sm text-body-sm text-on-surface-variant mb-4">Hiện trạng phân bổ tài liệu</p>

          <div className="relative flex items-center justify-center my-3">
            <svg className="w-36 h-36 transform -rotate-90" viewBox="0 0 36 36">
              <path className="text-surface-container" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" stroke="currentColor" strokeWidth="4.5" />
              <path className="text-secondary stroke-current" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" strokeDasharray={`${availPct}, 100`} strokeLinecap="butt" strokeWidth="4.5" />
              <path className="text-primary-container stroke-current" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" strokeDasharray={`${borrowPct}, 100`} strokeDashoffset={`-${availPct}`} strokeLinecap="butt" strokeWidth="4.5" />
              <path className="text-error stroke-current" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" fill="none" strokeDasharray={`${issuePct}, 100`} strokeDashoffset={`-${availPct + borrowPct}`} strokeLinecap="butt" strokeWidth="4.5" />
            </svg>
            <div className="absolute flex flex-col items-center justify-center text-center">
              <span className="font-headline-lg text-headline-lg font-bold text-on-surface">{Math.round(availPct)}%</span>
              <span className="font-label-sm text-label-sm text-outline font-semibold">TRÊN KỆ</span>
            </div>
          </div>

          <div className="space-y-2 mt-4 text-on-surface font-body-sm text-body-sm">
            <div className="flex items-center justify-between gap-1">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-secondary rounded-sm shrink-0" />
                Trên kệ sẵn sàng
              </span>
              <span className="font-code-md text-code-md font-bold">{availPct}%</span>
            </div>
            <div className="flex items-center justify-between gap-1">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-primary-container rounded-sm shrink-0" />
                Đang mượn ngoài
              </span>
              <span className="font-code-md text-code-md font-bold">{borrowPct}%</span>
            </div>
            <div className="flex items-center justify-between gap-1">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 bg-error rounded-sm shrink-0" />
                Hỏng / Mất / Xử lý
              </span>
              <span className="font-code-md text-code-md font-bold text-error">{issuePct}%</span>
            </div>
          </div>
        </div>

        <div className="pt-3 font-label-sm text-label-sm text-outline uppercase tracking-wider text-center border-t border-surface-container mt-4">
          Tổng kho: {num(dist.total)} bản sao
        </div>
      </div>
    </div>
  );
}

import { Link } from 'react-router-dom';

const BAR_COLORS = ['bg-primary-container', 'bg-primary', 'bg-secondary', 'bg-tertiary-container', 'bg-outline'];

export default function XuHuongMuonTra({ monthlyTrend, topCategories }) {
  const maxVal = Math.max(
    1,
    ...monthlyTrend.flatMap((m) => [m.borrowed || 0, m.returned || 0, m.overdue || 0])
  );
  const plotH = 190;
  const xAt = (idx) => 70 + idx * 90;
  const hFor = (v) => Math.round(((v || 0) / maxVal) * plotH);
  const yFor = (v) => 210 - hFor(v);

  const overduePoints = monthlyTrend.map((m, idx) => `${xAt(idx) + 23},${yFor(m.overdue)}`).join(' ');
  const peak = [...monthlyTrend].sort((a, b) => b.borrowed - a.borrowed)[0];
  const maxCat = topCategories[0]?.count || 1;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-space-lg">
      <div className="xl:col-span-7 bg-surface-container-lowest p-space-lg rounded-md shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-space-md">
            <div>
              <h2 className="font-headline-sm text-headline-sm text-on-surface font-bold">
                Xu hướng mượn & trả tài liệu (6 tháng gần nhất)
              </h2>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                So sánh lưu lượng mượn, trả và số lượt quá hạn theo từng tháng
              </p>
            </div>
            <div className="flex items-center gap-space-md font-label-sm text-label-sm">
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 bg-primary-container rounded-sm inline-block" />
                <span className="text-on-surface-variant">Lượt mượn</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-3 bg-secondary rounded-sm inline-block" />
                <span className="text-on-surface-variant">Lượt trả</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-error inline-block" />
                <span className="text-on-surface-variant">Trễ hạn</span>
              </div>
            </div>
          </div>

          <div className="relative w-full h-72 pt-4">
            <svg className="w-full h-full overflow-visible" preserveAspectRatio="none" viewBox="0 0 600 240">
              {[20, 70, 120, 170].map((y, i) => (
                <g key={y}>
                  <line stroke="#f0f3ff" strokeDasharray="3,3" strokeWidth="1" x1="40" x2="590" y1={y} y2={y} />
                  <text className="fill-outline text-[11px] font-mono" textAnchor="end" x="32" y={y + 4}>
                    {Math.round((maxVal * (4 - i)) / 4)}
                  </text>
                </g>
              ))}
              <line stroke="#e7eeff" strokeWidth="1.5" x1="40" x2="590" y1="210" y2="210" />
              <text className="fill-outline text-[11px] font-mono" textAnchor="end" x="32" y="214">0</text>

              {monthlyTrend.map((m, idx) => {
                const x = xAt(idx);
                const bh = hFor(m.borrowed);
                const rh = hFor(m.returned);
                return (
                  <g key={m.key} className="cursor-pointer">
                    <rect className="transition-opacity hover:opacity-85" fill="#4f46e5" height={bh} rx="1" width="22" x={x} y={210 - bh}>
                      <title>{`${m.label}: ${m.borrowed} lượt mượn`}</title>
                    </rect>
                    <rect className="transition-opacity hover:opacity-85" fill="#006c49" height={rh} rx="1" width="22" x={x + 24} y={210 - rh}>
                      <title>{`${m.label}: ${m.returned} lượt trả`}</title>
                    </rect>
                    <text className="fill-on-surface-variant text-[11px] font-medium" textAnchor="middle" x={x + 23} y="228">
                      {m.shortLabel}
                    </text>
                  </g>
                );
              })}

              {monthlyTrend.length > 0 && (
                <>
                  <polyline fill="none" points={overduePoints} stroke="#ba1a1a" strokeWidth="2.5" />
                  {monthlyTrend.map((m, idx) => (
                    <circle key={m.key} cx={xAt(idx) + 23} cy={yFor(m.overdue)} fill="#ba1a1a" r="3.5" stroke="#ffffff" strokeWidth="1.5">
                      <title>{`${m.label}: ${m.overdue} quá hạn`}</title>
                    </circle>
                  ))}
                </>
              )}
            </svg>
          </div>
        </div>

        <div className="mt-space-sm pt-space-sm bg-surface-container-low p-space-sm rounded-sm flex items-center justify-between text-body-sm text-on-surface-variant">
          <div className="flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[18px] text-primary">info</span>
            <span>
              {peak
                ? <>Tháng có lượng mượn cao nhất: <strong>{peak.label}</strong> ({peak.borrowed} lượt).</>
                : 'Chưa có dữ liệu lưu thông.'}
            </span>
          </div>
        </div>
      </div>

      <div className="xl:col-span-5 bg-surface-container-lowest p-space-lg rounded-md shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between pb-space-md">
            <div>
              <h2 className="font-headline-sm text-headline-sm text-on-surface font-bold">
                Top 5 Chuyên đề & Thể loại sách
              </h2>
              <p className="font-body-sm text-body-sm text-on-surface-variant">
                Khối lượng sách được độc giả khai thác cao nhất trong kỳ
              </p>
            </div>
          </div>

          <div className="space-y-space-md mt-space-sm">
            {topCategories.length === 0 && (
              <p className="text-sm text-on-surface-variant">Không có dữ liệu thể loại trong khoảng thời gian đã chọn.</p>
            )}
            {topCategories.map((cat, idx) => {
              const barW = Math.round((cat.count / maxCat) * 100);
              return (
                <div key={cat.name}>
                  <div className="flex items-center justify-between text-body-sm mb-1">
                    <span className="font-semibold text-on-surface flex items-center gap-1.5">
                      <span className={`w-5 h-5 rounded-sm flex items-center justify-center font-code-md text-code-md ${idx === 0 ? 'bg-primary-container text-on-primary' : 'bg-surface-container text-on-surface'}`}>
                        {idx + 1}
                      </span>
                      {cat.name}
                    </span>
                    <span className="font-code-md text-code-md font-bold text-on-surface">
                      {cat.count} lượt <span className="font-normal text-outline text-[11px]">({cat.percentage}%)</span>
                    </span>
                  </div>
                  <div className="w-full bg-surface-container h-2.5 rounded-sm overflow-hidden">
                    <div className={`${BAR_COLORS[idx] || 'bg-outline'} h-full rounded-sm`} style={{ width: `${barW}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-space-md pt-space-sm border-t border-surface-container flex items-center justify-between font-label-md text-label-md">
          <span className="text-on-surface-variant">Theo dữ liệu lưu thông thực tế</span>
          <Link to="/quan-ly-the-loai" className="text-primary hover:text-primary-container font-semibold flex items-center gap-1">
            <span>Xem chi tiết danh mục</span>
            <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

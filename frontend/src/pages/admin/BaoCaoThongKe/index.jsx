import { useCallback, useEffect, useState } from 'react';
import { api, qs } from '../../../lib/api';
import { useToast } from '../../../context/ToastContext';
import Section1 from './Section1';
import Section2 from './Section2';
import XuHuongMuonTra from './XuHuongMuonTra';
import TyLeKhaiThac from './TyLeKhaiThac';
import DanhSachBanDoc from './DanhSachBanDoc';

export default function BaoCaoThongKePage() {
  const toast = useToast();
  const [filters, setFilters] = useState({
    range: 'year',
    from: '',
    to: '',
    patronType: '',
  });
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadReports = useCallback(() => {
    const query = { range: filters.range };
    if (filters.range === 'custom' && filters.from && filters.to) {
      query.from = filters.from;
      query.to = filters.to;
    }
    if (filters.patronType) query.patronType = filters.patronType;
    return api(`/loans/reports?${qs(query)}`)
      .then(setData)
      .catch((e) => { setError(e.message || 'Không tải được báo cáo thống kê'); })
      .finally(() => { setLoading(false); });
  }, [filters]);

  const reloadReports = () => {
    setLoading(true);
    setError('');
    return loadReports();
  };

  const changeFilters = (update) => {
    const next = typeof update === 'function' ? update(filters) : update;
    if (next === filters) return;
    setFilters(next);
    if (next.range !== 'custom' || (next.from && next.to)) {
      setLoading(true);
      setError('');
    }
  };

  useEffect(() => {
    if (filters.range === 'custom' && (!filters.from || !filters.to)) return;
    loadReports();
  }, [filters, loadReports]);

  const handleExportReport = () => {
    if (!data) return;
    const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const k = data.kpis || {};
    const lines = [
      ['CHỈ SỐ BÁO CÁO THƯ VIỆN', 'GIÁ TRỊ'].map(cell).join(','),
      ['Tổng lượt mượn', k.totalBorrowed].map(cell).join(','),
      ['Tổng lượt trả', k.totalReturned].map(cell).join(','),
      ['Tỷ lệ trả đúng hạn (%)', k.onTimeRate].map(cell).join(','),
      ['Sách trễ hạn đã thu hồi', k.overdueRecovered].map(cell).join(','),
      ['Sách đang trễ hạn chưa trả', k.overdueActive].map(cell).join(','),
      ['Tổng tiền phạt đã thu (VNĐ)', k.collectedFines].map(cell).join(','),
      '',
      ['DANH SÁCH ĐANG TRỄ HẠN', 'MÃ ĐỘC GIẢ', 'LỚP/ĐƠN VỊ', 'TÊN SÁCH', 'MÃ ĐKCB', 'HẠN TRẢ', 'SỐ NGÀY TRỄ', 'PHẠT TẠM TÍNH'].map(cell).join(','),
      ...(data.overdueList || []).map((o) => [
        o.patronName,
        o.studentCode,
        o.className,
        o.bookTitle,
        o.accessionNo,
        o.dueDate,
        o.lateDays,
        o.estimatedFine,
      ].map(cell).join(',')),
    ];
    const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bao-cao-thong-ke-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast('Đã xuất báo cáo thống kê ra CSV');
  };

  return (
    <main className="relative pt-16 bg-surface min-h-screen">
      <div className="flex flex-col w-full">
        <div className="p-space-lg max-w-[1600px] w-full mx-auto space-y-space-lg">
          <Section1
            filters={filters}
            setFilters={changeFilters}
            patronTypes={data?.patronTypes || []}
            onPrint={() => window.print()}
            onExport={handleExportReport}
          />

          {loading && !data && (
            <div className="bg-surface-container-lowest p-8 rounded-md text-center text-on-surface-variant">
              Đang tổng hợp dữ liệu báo cáo…
            </div>
          )}

          {error && (
            <div role="alert" className="p-4 bg-error-container text-on-error-container rounded-sm flex items-center justify-between">
              <span>{error}</span>
              <button type="button" onClick={reloadReports} className="underline font-semibold">Thử lại</button>
            </div>
          )}

          {data && (
            <>
              <Section2 kpis={data.kpis} />
              <XuHuongMuonTra
                monthlyTrend={data.monthlyTrend || []}
                topCategories={data.topCategories || []}
              />
              <TyLeKhaiThac
                totalBorrowed={data.kpis?.totalBorrowed || 0}
                patronTypeBreakdown={data.patronTypeBreakdown || []}
                peakHours={data.peakHours || []}
              />
              <DanhSachBanDoc
                rows={data.overdueList || []}
                onRefresh={reloadReports}
              />
            </>
          )}
        </div>
      </div>
    </main>
  );
}

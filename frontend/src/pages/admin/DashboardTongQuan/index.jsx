import { useCallback, useEffect, useState } from 'react';
import { api } from '../../../lib/api';
import { useToast } from '../../../context/ToastContext';
import BangDieuKhienThu from './BangDieuKhienThu';
import Section2 from './Section2';
import XuHuongMuonTra from './XuHuongMuonTra';
import GiaoDichLuuThong from './GiaoDichLuuThong';

export default function DashboardTongQuanPage() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState('');

  const loadDashboard = useCallback((isManualSync = false) => api('/loans/dashboard')
    .then((res) => {
      setData(res);
      if (isManualSync) toast('Đã đồng bộ dữ liệu mới nhất');
    })
    .catch((e) => { setError(e.message || 'Không tải được dữ liệu bảng điều khiển'); })
    .finally(() => {
      setLoading(false);
      setSyncing(false);
    }), [toast]);

  const reloadDashboard = (isManualSync = false) => {
    if (isManualSync) setSyncing(true);
    else setLoading(true);
    setError('');
    return loadDashboard(isManualSync);
  };

  useEffect(() => {
    loadDashboard(false);
  }, [loadDashboard]);

  const handleExportQuickCsv = () => {
    if (!data) return;
    const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const k = data.kpis || {};
    const lines = [
      ['Chỉ số', 'Giá trị'].map(cell).join(','),
      ['Ngày thống kê', data.today].map(cell).join(','),
      ['Tổng đầu sách', k.totalBooks].map(cell).join(','),
      ['Tổng bản sao', k.totalCopies].map(cell).join(','),
      ['Bản sao sẵn sàng', k.availableCopies].map(cell).join(','),
      ['Độc giả hoạt động', k.activePatrons].map(cell).join(','),
      ['Lượt sách đang mượn', k.borrowingCount].map(cell).join(','),
      ['Sách quá hạn', k.overdueCount].map(cell).join(','),
      ['Tổng tiền phạt đã thu (VNĐ)', k.collectedFines].map(cell).join(','),
    ];
    const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tong-quan-thu-vien-${data.today || new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast('Đã xuất báo cáo tổng quan CSV');
  };

  return (
    <main className="relative pt-16 bg-surface min-h-screen">
      <div className="w-full max-w-[1600px] mx-auto p-space-lg">
        <div className="flex flex-col w-full gap-space-lg">
          <BangDieuKhienThu
            today={data?.today}
            syncing={syncing}
            onExport={handleExportQuickCsv}
            onSync={() => reloadDashboard(true)}
          />

          {loading && !data && (
            <div className="bg-surface-container-lowest p-8 rounded-sm text-center text-on-surface-variant">
              Đang tổng hợp số liệu thư viện…
            </div>
          )}

          {error && (
            <div role="alert" className="p-4 bg-error-container text-on-error-container rounded-sm flex items-center justify-between">
              <span>{error}</span>
              <button type="button" onClick={() => reloadDashboard(false)} className="underline font-semibold">Thử lại</button>
            </div>
          )}

          {data && (
            <>
              <Section2 kpis={data.kpis} />
              <XuHuongMuonTra
                monthlyTrend={data.monthlyTrend || []}
                topCategories={data.topCategories || []}
                totalCategories={data.totalCategories || 0}
                inventoryBreakdown={data.inventoryBreakdown || {}}
              />
              <GiaoDichLuuThong
                transactions={data.recentTransactions || []}
                overdueAlerts={data.overdueAlerts || []}
                finePerDay={data.finePerDay || 1000}
                onReminded={() => reloadDashboard(false)}
              />
            </>
          )}
        </div>
      </div>
    </main>
  );
}

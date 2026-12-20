import { useCallback, useEffect, useState } from 'react';
import { useToast } from '../../../context/ToastContext';
import { getDashboardStats } from '../../../lib/stats';
import BangDieuKhienThu from './BangDieuKhienThu';
import Section2 from './Section2';
import XuHuongMuonTra from './XuHuongMuonTra';
import GiaoDichLuuThong from './GiaoDichLuuThong';

export default function DashboardTongQuanPage() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const loadStats = useCallback(async () => {
    setRefreshing(true);
    setError('');
    try {
      const res = await getDashboardStats();
      setData(res);
      toast('Đã đồng bộ dữ liệu bảng điều khiển');
    } catch (err) {
      const message = err?.message || 'Không tải được dữ liệu bảng điều khiển';
      setError(message);
      toast(message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [toast]);

  useEffect(() => {
    let active = true;
    getDashboardStats()
      .then((res) => {
        if (active) {
          setData(res);
          setError('');
        }
      })
      .catch((err) => {
        if (active) setError(err?.message || 'Không tải được dữ liệu bảng điều khiển');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  return (
    <main className="relative pt-16 bg-surface min-h-screen">
      <div className="w-full max-w-[1600px] mx-auto p-space-lg">
        <div className="flex flex-col w-full gap-space-lg">
          <BangDieuKhienThu
            data={data}
            refreshing={refreshing || loading}
            onRefresh={loadStats}
          />
          {error && (
            <div role="alert" className="bg-error-container text-on-error-container px-4 py-3 rounded-sm flex items-center justify-between gap-3 text-sm">
              <span>{error}</span>
              <button
                type="button"
                onClick={loadStats}
                className="px-3 py-1 rounded-sm bg-surface-container-lowest text-on-surface font-semibold hover:bg-surface-container"
              >
                Thử lại
              </button>
            </div>
          )}
          <Section2 kpi={data?.kpi} loading={loading && !data} />
          <XuHuongMuonTra
            monthlyTrend={data?.monthlyTrend}
            topCategories={data?.topCategories}
            inventoryDistribution={data?.inventoryDistribution}
            loading={loading && !data}
          />
          <GiaoDichLuuThong
            initialTransactions={data?.recentTransactions}
            urgentOverdue={data?.urgentOverdue}
            loading={loading && !data}
          />
        </div>
      </div>
    </main>
  );
}

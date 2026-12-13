import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useToast } from '../../../context/ToastContext';
import { fmtDate } from '../../../lib/format';
import { getRecentTransactions, remindLoanItems } from '../../../lib/stats';

const num = (v) => new Intl.NumberFormat('vi-VN').format(Number(v || 0));

const fmtHour = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
};

const toneBadge = {
  primary: 'bg-surface-container-highest text-primary',
  secondary: 'bg-secondary-fixed text-on-secondary-fixed',
  error: 'bg-error-container text-on-error-container',
};

const toneDot = {
  primary: 'bg-primary',
  secondary: 'bg-secondary',
  error: 'bg-error',
};

export default function GiaoDichLuuThong({ initialTransactions, urgentOverdue, loading }) {
  const toast = useToast();
  const [txType, setTxType] = useState('all');
  const [page, setPage] = useState(1);
  const [txState, setTxState] = useState({ key: '', data: [], pagination: { page: 1, pageCount: 1, total: 0 }, loading: false });
  const [remindingId, setRemindingId] = useState('');

  async function loadTransactions(nextType, nextPage) {
    const key = `${nextType}:${nextPage}`;
    setTxState((s) => ({ ...s, key, loading: true }));
    try {
      const res = await getRecentTransactions({ type: nextType, page: nextPage, pageSize: 5 });
      setTxState({
        key,
        data: res.data || [],
        pagination: res.meta?.pagination || { page: nextPage, pageCount: 1, total: 0 },
        loading: false,
      });
    } catch (err) {
      toast(err?.message || 'Không tải được giao dịch gần nhất');
      setTxState((s) => ({ ...s, loading: false }));
    }
  }

  function changeType(nextType) {
    setTxType(nextType);
    setPage(1);
    if (nextType === 'all' && initialTransactions) {
      setTxState({ key: '', data: [], pagination: { page: 1, pageCount: 1, total: 0 }, loading: false });
      return;
    }
    loadTransactions(nextType, 1);
  }

  function goPage(nextPage) {
    setPage(nextPage);
    if (txType === 'all' && nextPage === 1 && initialTransactions) {
      setTxState({ key: '', data: [], pagination: { page: 1, pageCount: 1, total: 0 }, loading: false });
      return;
    }
    loadTransactions(txType, nextPage);
  }

  async function handleRemind(loanItemIds, key) {
    if (!loanItemIds.length || remindingId) return;
    setRemindingId(key);
    try {
      const res = await remindLoanItems(loanItemIds);
      const sentCount = res.sent?.length || 0;
      const failCount = res.failed?.length || 0;
      if (sentCount > 0) {
        toast(`Đã gửi ${sentCount} email nhắc nhở${failCount ? ` (${failCount} chưa có email hoặc lỗi SMTP)` : ''}`);
      } else {
        toast('Không gửi được email nhắc nhở (độc giả chưa có email hoặc chưa cấu hình SMTP)');
      }
    } catch (err) {
      toast(err?.message || 'Không gửi được email nhắc nhở');
    } finally {
      setRemindingId('');
    }
  }

  const useInitial = txType === 'all' && page === 1 && !txState.loading && txState.key !== 'all:1';
  const overdueItems = urgentOverdue?.items || [];
  const totalOverdue = urgentOverdue?.total || 0;
  const finePerDay = urgentOverdue?.finePerDay ?? 1000;
  const rows = useInitial ? (initialTransactions?.data || []) : (txState.data || []);
  const pagination = useInitial
    ? (initialTransactions?.meta?.pagination || { page: 1, pageCount: 1, total: 0 })
    : txState.pagination;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-space-lg">
      <div className="xl:col-span-8 bg-surface-container-lowest p-space-md rounded-sm shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-sm bg-primary-fixed flex items-center justify-center text-primary">
                <span className="material-symbols-outlined text-[20px]">swap_horiz</span>
              </div>
              <div>
                <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">Giao dịch Lưu thông gần nhất</h2>
                <p className="font-body-sm text-body-sm text-on-surface-variant">Lượt mượn và trả được ghi nhận mới nhất trong hệ thống</p>
              </div>
            </div>
            <div className="flex items-center gap-space-sm">
              <select
                aria-label="Lọc loại giao dịch"
                value={txType}
                onChange={(e) => changeType(e.target.value)}
                className="px-2.5 py-1.5 bg-surface-container-low hover:bg-surface-container font-label-md text-label-md text-on-surface rounded-sm border border-transparent focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
              >
                <option value="all">Tất cả giao dịch</option>
                <option value="checkout">Mượn mới</option>
                <option value="return">Trả sách</option>
              </select>
              <Link to="/phieu-muon-tra" className="font-label-md text-label-md text-primary font-semibold hover:underline">
                Xem tất cả phiếu
              </Link>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left font-body-sm text-body-sm border-collapse">
              <thead>
                <tr className="bg-surface-container-low text-outline font-label-sm text-label-sm uppercase tracking-wider">
                  <th className="py-2.5 px-3 font-semibold">Độc giả</th>
                  <th className="py-2.5 px-3 font-semibold">Lớp / Đơn vị</th>
                  <th className="py-2.5 px-3 font-semibold">Tên tài liệu & Mã ĐKCB</th>
                  <th className="py-2.5 px-3 font-semibold">Thời gian</th>
                  <th className="py-2.5 px-3 font-semibold">Thủ thư</th>
                  <th className="py-2.5 px-3 font-semibold text-center">Trạng thái</th>
                </tr>
              </thead>
              <tbody>
                {(loading || txState.loading) && rows.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-on-surface-variant">Đang tải giao dịch...</td>
                  </tr>
                )}
                {!loading && !txState.loading && rows.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-on-surface-variant">Chưa có giao dịch lưu thông nào.</td>
                  </tr>
                )}
                {rows.map((row, idx) => (
                  <tr
                    key={row.id}
                    className={`hover:bg-surface-container-low transition-colors ${idx % 2 === 1 ? 'bg-surface-container-low/40' : 'bg-surface-container-lowest'}`}
                  >
                    <td className="py-2.5 px-3">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-sm bg-surface-container-high flex items-center justify-center font-bold font-code-md text-primary text-[11px] shrink-0">
                          {row.initials}
                        </div>
                        <div>
                          <div className="font-semibold text-on-surface font-label-md text-label-md">{row.patronName}</div>
                          <div className="font-code-md text-code-md text-outline">{row.studentCode || row.code}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 font-medium text-on-surface">{row.className}</td>
                    <td className="py-2.5 px-3">
                      <div className="font-medium text-on-surface line-clamp-1">{row.bookTitle}</div>
                      <div className="font-code-md text-code-md text-on-surface-variant font-mono">
                        {row.accessionNo ? `DKCB: ${row.accessionNo}` : row.code}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-on-surface-variant whitespace-nowrap">
                      <div>{fmtHour(row.timestamp)}</div>
                      <div className="text-[11px] text-outline">{fmtDate(row.timestamp)}</div>
                    </td>
                    <td className="py-2.5 px-3 text-on-surface">{row.librarianName}</td>
                    <td className="py-2.5 px-3 text-center whitespace-nowrap">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-sm font-label-sm text-label-sm font-semibold ${toneBadge[row.statusTone] || toneBadge.primary}`}>
                        <span className={`w-1.5 h-1.5 rounded-full mr-1 ${toneDot[row.statusTone] || toneDot.primary}`} />
                        {row.statusLabel}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="pt-3 font-body-sm text-body-sm text-on-surface-variant flex items-center justify-between border-t border-surface-container mt-3">
          <span>
            Hiển thị {rows.length} / {num(pagination.total)} giao dịch
          </span>
          <div className="flex items-center gap-1 font-label-sm text-label-sm">
            <button
              type="button"
              className="px-2 py-1 rounded-sm bg-surface-container hover:bg-surface-dim text-on-surface disabled:opacity-40 cursor-pointer"
              disabled={txState.loading || pagination.page <= 1}
              onClick={() => goPage(pagination.page - 1)}
            >
              Trước
            </button>
            <span className="px-2 font-semibold text-primary">
              {pagination.page} / {pagination.pageCount}
            </span>
            <button
              type="button"
              className="px-2 py-1 rounded-sm bg-surface-container hover:bg-surface-dim text-on-surface disabled:opacity-40 cursor-pointer"
              disabled={txState.loading || pagination.page >= pagination.pageCount}
              onClick={() => goPage(pagination.page + 1)}
            >
              Sau
            </button>
          </div>
        </div>
      </div>

      <div className="xl:col-span-4 bg-surface-container-lowest p-space-md rounded-sm shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-sm bg-error-container flex items-center justify-center text-error">
                <span className="material-symbols-outlined text-[20px]">notifications_active</span>
              </div>
              <div>
                <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold flex items-center gap-1.5">
                  Cảnh báo quá hạn
                  <span className="bg-error text-on-error font-code-md text-[11px] px-1.5 py-0.2 rounded-sm font-bold">
                    {num(totalOverdue)}
                  </span>
                </h2>
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  Độc giả đang trễ hạn trả sách ({num(urgentOverdue?.over7DaysCount)} trường hợp &gt; 7 ngày)
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={overdueItems.length === 0 || !!remindingId}
              className="bg-error-container text-on-error-container hover:bg-error hover:text-on-error font-label-sm text-label-sm font-semibold px-2.5 py-1 rounded-sm transition-colors flex items-center gap-1 cursor-pointer disabled:opacity-40"
              onClick={() => handleRemind(overdueItems.map((i) => i.loanItemId), '__all__')}
            >
              <span className="material-symbols-outlined text-[14px]">send</span>
              {remindingId === '__all__' ? 'Đang gửi...' : 'Nhắc tất cả'}
            </button>
          </div>

          <div className="space-y-3 mt-4 max-h-[340px] overflow-y-auto pr-1">
            {overdueItems.length === 0 ? (
              <div className="p-6 bg-surface-container-low rounded-sm text-center text-sm text-on-surface-variant">
                Hiện không có tài liệu quá hạn.
              </div>
            ) : (
              overdueItems.map((item) => (
                <div key={item.loanItemId} className="p-3 bg-surface-container-low rounded-sm hover:bg-surface-container transition-colors">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="font-label-md text-label-md font-bold text-on-surface">{item.patronName}</span>
                        <span className="bg-surface-container text-on-surface-variant font-code-md text-[11px] px-1 rounded-sm font-medium">
                          {item.className}
                        </span>
                      </div>
                      <div className="font-body-sm text-body-sm text-on-surface mt-0.5 truncate" title={item.bookTitle}>
                        {item.bookTitle}
                      </div>
                      <div className="flex items-center gap-2 font-code-md text-code-md mt-1">
                        <span className="text-error font-bold flex items-center gap-0.5">
                          <span className="material-symbols-outlined text-[14px]">schedule</span>
                          Quá hạn: {item.lateDays} ngày
                        </span>
                        <span className="text-outline">|</span>
                        <span className="text-on-surface-variant">Phạt: {num(item.estimatedFine)} đ</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!!remindingId || !item.email}
                      title={!item.email ? 'Độc giả chưa có email' : 'Gửi email nhắc nhở'}
                      className="bg-primary-container hover:bg-primary text-on-primary font-label-sm text-label-sm px-2 py-1 rounded-sm transition-colors flex items-center gap-1 whitespace-nowrap shadow-sm cursor-pointer disabled:opacity-40"
                      onClick={() => handleRemind([item.loanItemId], item.loanItemId)}
                    >
                      <span className="material-symbols-outlined text-[13px]">mail</span>
                      {remindingId === item.loanItemId ? 'Đang gửi' : 'Nhắc nhở'}
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="mt-4 pt-3 flex items-center justify-between text-on-surface-variant font-body-sm text-body-sm border-t border-surface-container">
          <span className="flex items-center gap-1 text-[12px]">
            <span className="material-symbols-outlined text-[16px] text-outline">info</span>
            Quy chuẩn phạt trễ: {num(finePerDay)} đ / ngày
          </span>
          <Link to="/phieu-muon-tra" className="font-label-md text-label-md text-primary font-semibold hover:underline">
            Danh sách phiếu phạt
          </Link>
        </div>
      </div>
    </div>
  );
}

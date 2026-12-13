import { useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../../lib/api';
import { useToast } from '../../../context/ToastContext';

export default function GiaoDichLuuThong({
  transactions,
  overdueAlerts,
  finePerDay,
  onReminded,
}) {
  const toast = useToast();
  const [filterType, setFilterType] = useState('all');
  const [txPage, setTxPage] = useState(1);
  const [sendingId, setSendingId] = useState(null);
  const [sendingAll, setSendingAll] = useState(false);

  const filteredTx = transactions.filter((t) => (filterType === 'all' ? true : t.type === filterType));
  const txPerPage = 5;
  const txPageCount = Math.max(1, Math.ceil(filteredTx.length / txPerPage));
  const currentTxPage = Math.min(txPage, txPageCount);
  const visibleTx = filteredTx.slice((currentTxPage - 1) * txPerPage, currentTxPage * txPerPage);

  const initials = (name) =>
    String(name || 'DG')
      .trim()
      .split(/\s+/)
      .slice(-2)
      .map((w) => w[0]?.toUpperCase() || '')
      .join('');

  const sendReminder = async (ids, singleId = null) => {
    if (!ids.length) return;
    if (singleId) setSendingId(singleId);
    else setSendingAll(true);
    try {
      const res = await api('/notifications/remind', {
        method: 'POST',
        body: { loanItemIds: ids },
      });
      toast(`Đã gửi ${res.sent?.length || 0} email nhắc nhở${res.failed?.length ? `; thất bại ${res.failed.length}` : ''}`);
      onReminded?.();
    } catch (e) {
      toast(e.message || 'Không gửi được email nhắc nhở');
    } finally {
      setSendingId(null);
      setSendingAll(false);
    }
  };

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
                <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold">
                  Giao dịch Lưu thông gần nhất
                </h2>
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  Lượt mượn và trả sách được ghi nhận gần đây trong hệ thống
                </p>
              </div>
            </div>
            <div className="flex items-center gap-space-sm">
              <select
                className="px-2.5 py-1 bg-surface-container-low font-label-md text-label-md text-on-surface rounded-sm cursor-pointer"
                value={filterType}
                onChange={(e) => {
                  setFilterType(e.target.value);
                  setTxPage(1);
                }}
              >
                <option value="all">Tất cả giao dịch</option>
                <option value="borrow">Chỉ lượt mượn</option>
                <option value="return">Chỉ lượt trả</option>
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
                {visibleTx.length === 0 && (
                  <tr>
                    <td colSpan={6} className="p-6 text-center text-on-surface-variant">
                      Chưa có giao dịch lưu thông nào.
                    </td>
                  </tr>
                )}
                {visibleTx.map((tx) => {
                  const d = tx.at ? new Date(tx.at) : null;
                  const timeStr = d ? d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) : '';
                  const dateStr = d ? d.toLocaleDateString('vi-VN') : '';
                  const badgeClass = tx.isLate
                    ? 'bg-error-container text-on-error-container'
                    : tx.type === 'return'
                      ? 'bg-secondary-fixed text-on-secondary-fixed'
                      : 'bg-surface-container-highest text-primary';
                  const dotClass = tx.isLate ? 'bg-error' : tx.type === 'return' ? 'bg-secondary' : 'bg-primary';

                  return (
                    <tr key={tx.id} className="hover:bg-surface-container-low transition-colors border-b border-surface-container/50">
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-sm bg-surface-container-high flex items-center justify-center font-bold font-code-md text-primary text-[11px]">
                            {initials(tx.patronName)}
                          </div>
                          <div>
                            <div className="font-semibold text-on-surface font-label-md text-label-md">{tx.patronName}</div>
                            <div className="font-code-md text-code-md text-outline">{tx.patronCode}</div>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 font-medium text-on-surface">{tx.className || '—'}</td>
                      <td className="py-2.5 px-3">
                        <div className="font-medium text-on-surface line-clamp-1">{tx.bookTitle}</div>
                        <div className="font-code-md text-code-md text-on-surface-variant font-mono">
                          {tx.accessionNo ? `ĐKCB: ${tx.accessionNo}` : tx.code}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-on-surface-variant whitespace-nowrap">
                        <div>{timeStr}</div>
                        <div className="text-[11px] text-outline">{dateStr}</div>
                      </td>
                      <td className="py-2.5 px-3 text-on-surface">{tx.librarian}</td>
                      <td className="py-2.5 px-3 text-center whitespace-nowrap">
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-sm font-label-sm text-label-sm font-semibold ${badgeClass}`}>
                          <span className={`w-1.5 h-1.5 rounded-full mr-1 ${dotClass}`} />
                          {tx.statusText}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="pt-3 font-body-sm text-body-sm text-on-surface-variant flex items-center justify-between mt-3">
          <span>Hiển thị {visibleTx.length} / {filteredTx.length} giao dịch gần đây</span>
          <div className="flex items-center gap-1 font-label-sm text-label-sm">
            <button
              type="button"
              className="px-2 py-1 rounded-sm bg-surface-container hover:bg-surface-dim text-on-surface disabled:opacity-50"
              disabled={currentTxPage <= 1}
              onClick={() => setTxPage((p) => Math.max(1, p - 1))}
            >
              Trước
            </button>
            <span className="px-2 font-semibold text-primary">{currentTxPage} / {txPageCount}</span>
            <button
              type="button"
              className="px-2 py-1 rounded-sm bg-surface-container hover:bg-surface-dim text-on-surface disabled:opacity-50"
              disabled={currentTxPage >= txPageCount}
              onClick={() => setTxPage((p) => Math.min(txPageCount, p + 1))}
            >
              Sau
            </button>
          </div>
        </div>
      </div>

      <div className="xl:col-span-4 bg-surface-container-lowest p-space-md rounded-sm shadow-sm flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-sm bg-error-container flex items-center justify-center text-error">
                <span className="material-symbols-outlined text-[20px]">notifications_active</span>
              </div>
              <div>
                <h2 className="font-headline-sm text-headline-sm text-on-surface font-semibold flex items-center gap-1.5">
                  Cảnh báo quá hạn
                  <span className="bg-error text-on-error font-code-md text-[11px] px-1.5 py-0.2 rounded-sm font-bold">
                    {overdueAlerts.length}
                  </span>
                </h2>
                <p className="font-body-sm text-body-sm text-on-surface-variant">Sách đang quá hạn chưa trả</p>
              </div>
            </div>
            <button
              type="button"
              disabled={sendingAll || overdueAlerts.length === 0}
              className="bg-error-container text-on-error-container hover:bg-error hover:text-on-error font-label-sm text-label-sm font-semibold px-2.5 py-1 rounded-sm transition-colors flex items-center gap-1 disabled:opacity-40"
              onClick={() => sendReminder(overdueAlerts.map((a) => a.loanItemId))}
            >
              <span className="material-symbols-outlined text-[14px]">send</span>
              {sendingAll ? 'Đang gửi…' : 'Nhắc tất cả'}
            </button>
          </div>

          <div className="space-y-3 mt-4 max-h-96 overflow-y-auto">
            {overdueAlerts.length === 0 && (
              <p className="text-sm text-on-surface-variant p-4 bg-surface-container-low rounded-sm text-center">
                Hiện không có sách nào quá hạn.
              </p>
            )}
            {overdueAlerts.slice(0, 5).map((item) => (
              <div key={item.loanItemId} className="p-3 bg-surface-container-low rounded-sm hover:bg-surface-container transition-colors">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-label-md text-label-md font-bold text-on-surface">{item.patronName}</span>
                      {item.className && (
                        <span className="bg-surface-container text-on-surface-variant font-code-md text-[11px] px-1 rounded-sm font-medium">
                          {item.className}
                        </span>
                      )}
                    </div>
                    <div className="font-body-sm text-body-sm text-on-surface mt-0.5 line-clamp-1">{item.bookTitle}</div>
                    <div className="flex items-center gap-2 font-code-md text-code-md mt-1">
                      <span className="text-error font-bold flex items-center gap-0.5">
                        <span className="material-symbols-outlined text-[14px]">schedule</span>
                        Quá hạn: {item.lateDays} ngày
                      </span>
                      <span className="text-outline">|</span>
                      <span className="text-on-surface-variant">
                        Phạt: {item.estimatedFine.toLocaleString('vi-VN')} đ
                      </span>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={sendingId === item.loanItemId || !item.email}
                    title={item.email ? `Gửi nhắc nhở tới ${item.email}` : 'Độc giả chưa có email'}
                    className="bg-primary-container hover:bg-primary text-on-primary font-label-sm text-label-sm px-2 py-1 rounded-sm transition-colors flex items-center gap-1 whitespace-nowrap shadow-sm disabled:opacity-40"
                    onClick={() => sendReminder([item.loanItemId], item.loanItemId)}
                  >
                    <span className="material-symbols-outlined text-[13px]">mail</span>
                    {sendingId === item.loanItemId ? 'Đang gửi' : 'Nhắc nhở'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-4 pt-3 flex items-center justify-between text-on-surface-variant font-body-sm text-body-sm">
          <span className="flex items-center gap-1 text-[12px]">
            <span className="material-symbols-outlined text-[16px] text-outline">info</span>
            Quy chuẩn phạt trễ: {Number(finePerDay).toLocaleString('vi-VN')} đ / ngày
          </span>
          <Link to="/bao-cao-thong-ke" className="font-label-md text-label-md text-primary font-semibold hover:underline">
            Danh sách phạt
          </Link>
        </div>
      </div>
    </div>
  );
}

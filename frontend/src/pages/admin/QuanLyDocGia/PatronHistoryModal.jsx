import { useEffect, useState } from 'react';
import { fmtDate, fmtTime, money } from '../../../lib/format';
import { getPatronHistory } from '../../../lib/patrons';

const STATUS_BADGE = {
  borrowing: { label: 'Đang mượn', cls: 'bg-primary-fixed text-on-primary-fixed-variant' },
  overdue: { label: 'Quá hạn', cls: 'bg-error-container text-on-error-container' },
  returned: { label: 'Đã trả', cls: 'bg-secondary-fixed text-on-secondary-fixed' },
};

export default function PatronHistoryModal({ documentId, onClose }) {
  const [state, setState] = useState({ loading: true, error: '', patron: null, items: [] });

  useEffect(() => {
    let active = true;
    getPatronHistory(documentId)
      .then((res) => {
        if (active) setState({ loading: false, error: '', patron: res.patron, items: res.data || [] });
      })
      .catch((err) => {
        if (active) setState({ loading: false, error: err?.message || 'Không tải được lịch sử mượn', patron: null, items: [] });
      });
    return () => { active = false; };
  }, [documentId]);

  const p = state.patron;

  return (
    <div
      className="fixed inset-0 z-50 bg-on-surface/40 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Lịch sử mượn trả độc giả"
    >
      <div className="bg-surface-container-lowest rounded-sm shadow-xl w-full max-w-4xl max-h-[85vh] flex flex-col overflow-hidden">
        <div className="px-5 py-4 border-b border-surface-container flex items-center justify-between gap-3">
          <div>
            <h2 className="font-headline-sm text-headline-sm font-bold text-on-surface">
              Lịch sử mượn trả {p ? `· ${p.fullName} (${p.studentCode})` : ''}
            </h2>
            {p?.state && (
              <p className="text-sm text-on-surface-variant mt-0.5">
                Đang mượn {p.state.borrowingCount}/{p.patronType?.maxBooks ?? 0} cuốn · Quá hạn {p.state.overdueCount} cuốn · Phí chưa thanh toán {money(p.state.unpaidFine)}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-sm border border-outline-variant hover:bg-surface-container text-sm cursor-pointer"
          >
            Đóng
          </button>
        </div>

        <div className="p-5 overflow-y-auto flex-1">
          {state.loading && <p role="status" className="text-sm text-on-surface-variant">Đang tải lịch sử mượn trả…</p>}
          {state.error && <p role="alert" className="p-3 bg-error-container text-on-error-container text-sm rounded-sm">{state.error}</p>}
          {!state.loading && !state.error && state.items.length === 0 && (
            <p className="text-center py-8 text-sm text-on-surface-variant">Độc giả chưa có lịch sử mượn sách.</p>
          )}
          {!state.loading && !state.error && state.items.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left border-collapse">
                <thead>
                  <tr className="bg-surface-container-low text-on-surface-variant text-xs uppercase">
                    <th className="p-2.5">Mã phiếu</th>
                    <th className="p-2.5">Tài liệu & ĐKCB</th>
                    <th className="p-2.5">Ngày mượn</th>
                    <th className="p-2.5">Hạn trả</th>
                    <th className="p-2.5">Ngày trả</th>
                    <th className="p-2.5">Trạng thái</th>
                    <th className="p-2.5 text-right">Phạt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-container">
                  {state.items.map((item) => {
                    const badge = STATUS_BADGE[item.status] || STATUS_BADGE.borrowing;
                    return (
                      <tr key={item.documentId} className="hover:bg-surface-container-low/50">
                        <td className="p-2.5 font-mono text-xs whitespace-nowrap">{item.loanCode || '—'}</td>
                        <td className="p-2.5">
                          <div className="font-medium text-on-surface">{item.bookTitle}</div>
                          <div className="text-xs text-on-surface-variant font-mono">
                            {item.accessionNo || item.barcode || '—'}
                            {item.renewCount > 0 ? ` · Gia hạn ${item.renewCount} lần` : ''}
                          </div>
                        </td>
                        <td className="p-2.5 whitespace-nowrap text-xs">{fmtTime(item.loanedAt)}</td>
                        <td className="p-2.5 whitespace-nowrap text-xs">{fmtDate(item.dueDate)}</td>
                        <td className="p-2.5 whitespace-nowrap text-xs">{item.returnedAt ? fmtTime(item.returnedAt) : '—'}</td>
                        <td className="p-2.5 whitespace-nowrap">
                          <span className={`px-2 py-0.5 rounded-sm text-xs font-semibold ${badge.cls}`}>
                            {badge.label}{item.lateDays > 0 ? ` (${item.lateDays}d)` : ''}
                          </span>
                        </td>
                        <td className="p-2.5 text-right whitespace-nowrap font-mono text-xs">
                          {item.fine > 0 ? (
                            <span className={item.fineCollected ? 'text-secondary' : 'text-error font-semibold'}>
                              {money(item.fine)} {item.fineCollected ? '(Đã thu)' : '(Chưa thu)'}
                            </span>
                          ) : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

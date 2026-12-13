import { useEffect, useState } from 'react';
import { api } from '../../../lib/api';
import { useToast } from '../../../context/ToastContext';

function CreateCopyModal({ options, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState({
    book: options.books[0]?.documentId || '',
    shelf: options.books[0]?.defaultShelfId || '',
    quantity: 1,
    accessionNo: '',
    barcode: '',
    condition: 'new',
    circulationStatus: 'available',
    importedAt: new Date().toISOString().slice(0, 10),
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleBookChange = (bookId) => {
    const found = options.books.find((b) => b.documentId === bookId);
    setForm((f) => ({
      ...f,
      book: bookId,
      shelf: found?.defaultShelfId || f.shelf,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.book) {
      setError('Vui lòng chọn đầu sách');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        book: form.book,
        shelf: form.shelf || null,
        quantity: Number(form.quantity) || 1,
        condition: form.condition,
        circulationStatus: form.circulationStatus,
        importedAt: form.importedAt,
      };
      if (Number(form.quantity) === 1) {
        if (form.accessionNo.trim()) payload.accessionNo = form.accessionNo.trim();
        if (form.barcode.trim()) payload.barcode = form.barcode.trim();
      }
      const res = await api('/copies/manage', { method: 'POST', body: { data: payload } });
      toast(`Đã thêm ${res.count || 1} bản sao mới`);
      onSaved();
    } catch (err) {
      setError(err.message || 'Không thêm được bản sao');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-inverse-surface/40 backdrop-blur-sm p-4">
      <div className="bg-surface-container-lowest w-full max-w-lg rounded-sm shadow-xl overflow-hidden">
        <div className="px-space-md py-3 bg-surface-container-low flex items-center justify-between">
          <span className="font-headline-sm font-bold text-on-surface">Thêm bản sao sách mới</span>
          <button type="button" onClick={onClose} className="text-on-surface-variant hover:text-error">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-space-md space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Đầu sách *</label>
            <select
              className="w-full h-9 px-3 bg-surface-container-low rounded-sm border border-outline-variant text-sm"
              value={form.book}
              onChange={(e) => handleBookChange(e.target.value)}
              required
            >
              <option value="">-- Chọn đầu sách --</option>
              {options.books.map((b) => (
                <option key={b.documentId} value={b.documentId}>
                  {b.title} — {b.author} {b.isbn ? `(${b.isbn})` : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">Số lượng bản sao</label>
              <input
                type="number"
                min={1}
                max={50}
                className="w-full h-9 px-3 bg-surface-container-low rounded-sm border border-outline-variant text-sm"
                value={form.quantity}
                onChange={(e) => setForm((f) => ({ ...f, quantity: e.target.value }))}
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Vị trí kệ</label>
              <select
                className="w-full h-9 px-3 bg-surface-container-low rounded-sm border border-outline-variant text-sm"
                value={form.shelf}
                onChange={(e) => setForm((f) => ({ ...f, shelf: e.target.value }))}
              >
                <option value="">Chưa xếp kệ</option>
                {options.shelves.map((s) => (
                  <option key={s.documentId} value={s.documentId}>
                    {s.code}{s.zone ? ` — ${s.zone}` : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {Number(form.quantity) === 1 && (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium mb-1">Mã ĐKCB (để trống để tự sinh)</label>
                <input
                  className="w-full h-9 px-3 bg-surface-container-low rounded-sm border border-outline-variant text-sm font-code-md"
                  placeholder="Tự sinh DKCB-XXXX"
                  value={form.accessionNo}
                  onChange={(e) => setForm((f) => ({ ...f, accessionNo: e.target.value }))}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Barcode (để trống để tự sinh)</label>
                <input
                  className="w-full h-9 px-3 bg-surface-container-low rounded-sm border border-outline-variant text-sm font-code-md"
                  placeholder="Tự sinh mã vạch"
                  value={form.barcode}
                  onChange={(e) => setForm((f) => ({ ...f, barcode: e.target.value }))}
                />
              </div>
            </div>
          )}

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">Tình trạng</label>
              <select
                className="w-full h-9 px-3 bg-surface-container-low rounded-sm border border-outline-variant text-sm"
                value={form.condition}
                onChange={(e) => setForm((f) => ({ ...f, condition: e.target.value }))}
              >
                <option value="new">Mới</option>
                <option value="good">Tốt</option>
                <option value="worn">Cũ</option>
                <option value="damaged">Hư hỏng</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Trạng thái</label>
              <select
                className="w-full h-9 px-3 bg-surface-container-low rounded-sm border border-outline-variant text-sm"
                value={form.circulationStatus}
                onChange={(e) => setForm((f) => ({ ...f, circulationStatus: e.target.value }))}
              >
                <option value="available">Sẵn sàng</option>
                <option value="processing">Đang xử lý</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Ngày nhập</label>
              <input
                type="date"
                className="w-full h-9 px-3 bg-surface-container-low rounded-sm border border-outline-variant text-sm"
                value={form.importedAt}
                onChange={(e) => setForm((f) => ({ ...f, importedAt: e.target.value }))}
              />
            </div>
          </div>

          {error && <p className="text-sm text-error bg-error-container/60 p-2 rounded-sm">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="h-9 px-4 bg-surface-container-low rounded-sm text-sm">
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-9 px-5 bg-primary text-on-primary rounded-sm text-sm font-semibold disabled:opacity-50"
            >
              {saving ? 'Đang tạo...' : 'Lưu bản sao'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function EditCopyModal({ copy, options, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState({
    accessionNo: copy.accessionNo || '',
    barcode: copy.barcode || '',
    book: copy.book?.documentId || '',
    shelf: copy.shelf?.documentId || '',
    condition: copy.condition || 'good',
    circulationStatus: copy.circulationStatus || 'available',
    importedAt: copy.importedAt || '',
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await api(`/copies/manage/${encodeURIComponent(copy.documentId)}`, {
        method: 'PUT',
        body: {
          data: {
            accessionNo: form.accessionNo.trim(),
            barcode: form.barcode.trim(),
            book: form.book,
            shelf: form.shelf || null,
            condition: form.condition,
            circulationStatus: form.circulationStatus,
            importedAt: form.importedAt || null,
          },
        },
      });
      toast('Đã cập nhật bản sao');
      onSaved();
    } catch (err) {
      setError(err.message || 'Không cập nhật được bản sao');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-inverse-surface/40 backdrop-blur-sm p-4">
      <div className="bg-surface-container-lowest w-full max-w-lg rounded-sm shadow-xl overflow-hidden">
        <div className="px-space-md py-3 bg-surface-container-low flex items-center justify-between">
          <span className="font-headline-sm font-bold text-on-surface">Chỉnh sửa bản sao {copy.accessionNo}</span>
          <button type="button" onClick={onClose} className="text-on-surface-variant hover:text-error">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-space-md space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">Mã ĐKCB *</label>
              <input
                className="w-full h-9 px-3 bg-surface-container-low rounded-sm border border-outline-variant text-sm font-code-md"
                value={form.accessionNo}
                onChange={(e) => setForm((f) => ({ ...f, accessionNo: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Barcode *</label>
              <input
                className="w-full h-9 px-3 bg-surface-container-low rounded-sm border border-outline-variant text-sm font-code-md"
                value={form.barcode}
                onChange={(e) => setForm((f) => ({ ...f, barcode: e.target.value }))}
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Đầu sách *</label>
            <select
              className="w-full h-9 px-3 bg-surface-container-low rounded-sm border border-outline-variant text-sm"
              value={form.book}
              onChange={(e) => setForm((f) => ({ ...f, book: e.target.value }))}
              required
            >
              {options.books.map((b) => (
                <option key={b.documentId} value={b.documentId}>
                  {b.title} — {b.author}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">Vị trí kệ</label>
              <select
                className="w-full h-9 px-3 bg-surface-container-low rounded-sm border border-outline-variant text-sm"
                value={form.shelf}
                onChange={(e) => setForm((f) => ({ ...f, shelf: e.target.value }))}
              >
                <option value="">Chưa xếp kệ</option>
                {options.shelves.map((s) => (
                  <option key={s.documentId} value={s.documentId}>
                    {s.code}{s.zone ? ` — ${s.zone}` : ''}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Ngày nhập</label>
              <input
                type="date"
                className="w-full h-9 px-3 bg-surface-container-low rounded-sm border border-outline-variant text-sm"
                value={form.importedAt}
                onChange={(e) => setForm((f) => ({ ...f, importedAt: e.target.value }))}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">Tình trạng vật lý</label>
              <select
                className="w-full h-9 px-3 bg-surface-container-low rounded-sm border border-outline-variant text-sm"
                value={form.condition}
                onChange={(e) => setForm((f) => ({ ...f, condition: e.target.value }))}
              >
                <option value="new">Mới</option>
                <option value="good">Tốt</option>
                <option value="worn">Cũ / Hao mòn</option>
                <option value="damaged">Hư hỏng</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Trạng thái lưu thông</label>
              <select
                className="w-full h-9 px-3 bg-surface-container-low rounded-sm border border-outline-variant text-sm"
                value={form.circulationStatus}
                onChange={(e) => setForm((f) => ({ ...f, circulationStatus: e.target.value }))}
              >
                <option value="available">Sẵn sàng trên kệ</option>
                <option value="borrowed">Đang cho mượn</option>
                <option value="processing">Đang xử lý</option>
                <option value="lost">Mất / Thất lạc</option>
              </select>
            </div>
          </div>

          {error && <p className="text-sm text-error bg-error-container/60 p-2 rounded-sm">{error}</p>}

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="h-9 px-4 bg-surface-container-low rounded-sm text-sm">
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-9 px-5 bg-primary text-on-primary rounded-sm text-sm font-semibold disabled:opacity-50"
            >
              {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function CopyHistoryModal({ copy, onClose }) {
  const [loading, setLoading] = useState(true);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api(`/copies/manage/${encodeURIComponent(copy.documentId)}/history`)
      .then((res) => {
        if (active) setHistory(res.history || []);
      })
      .catch((e) => {
        if (active) setError(e.message || 'Không tải được lịch sử');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [copy.documentId]);

  const formatDate = (d) => (d ? new Date(d).toLocaleDateString('vi-VN') : '—');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-inverse-surface/40 backdrop-blur-sm p-4">
      <div className="bg-surface-container-lowest w-full max-w-3xl rounded-sm shadow-xl overflow-hidden max-h-[85vh] flex flex-col">
        <div className="px-space-md py-3 bg-surface-container-low flex items-center justify-between">
          <div>
            <h3 className="font-headline-sm font-bold text-on-surface">
              Lịch sử luân chuyển: {copy.accessionNo}
            </h3>
            <p className="text-xs text-on-surface-variant">{copy.book?.title}</p>
          </div>
          <button type="button" onClick={onClose} className="text-on-surface-variant hover:text-error">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>
        <div className="p-space-md overflow-y-auto">
          {loading && <p className="text-sm text-center p-6">Đang tải lịch sử...</p>}
          {error && <p className="text-sm text-error p-4">{error}</p>}
          {!loading && !error && history.length === 0 && (
            <p className="text-sm text-on-surface-variant text-center p-6">Bản sao này chưa có lượt mượn nào.</p>
          )}
          {!loading && history.length > 0 && (
            <table className="w-full text-left text-sm border-collapse">
              <thead className="bg-surface-container-low">
                <tr>
                  <th className="p-2.5">Mã phiếu</th>
                  <th className="p-2.5">Độc giả</th>
                  <th className="p-2.5">Ngày mượn</th>
                  <th className="p-2.5">Hạn trả</th>
                  <th className="p-2.5">Ngày trả</th>
                  <th className="p-2.5">Trạng thái</th>
                  <th className="p-2.5 text-right">Phạt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-container">
                {history.map((h) => (
                  <tr key={h.documentId}>
                    <td className="p-2.5 font-code-md font-semibold">{h.loanCode}</td>
                    <td className="p-2.5">
                      {h.patron ? `${h.patron.fullName} (${h.patron.studentCode})` : '—'}
                    </td>
                    <td className="p-2.5">{formatDate(h.loanedAt)}</td>
                    <td className="p-2.5">{formatDate(h.dueDate)}</td>
                    <td className="p-2.5">{formatDate(h.returnedAt)}</td>
                    <td className="p-2.5">{h.status}</td>
                    <td className="p-2.5 text-right">{h.fine ? `${h.fine.toLocaleString('vi-VN')} đ` : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

function MoveShelfModal({ shelves, onClose, onConfirm }) {
  const [shelfId, setShelfId] = useState(shelves[0]?.documentId || '');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-inverse-surface/40 backdrop-blur-sm p-4">
      <div className="bg-surface-container-lowest w-full max-w-md rounded-sm shadow-xl overflow-hidden">
        <div className="px-space-md py-3 bg-surface-container-low flex items-center justify-between">
          <span className="font-headline-sm font-bold text-on-surface">Di chuyển bản sao sang kệ mới</span>
          <button type="button" onClick={onClose} className="text-on-surface-variant hover:text-error">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>
        <div className="p-space-md space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Chọn kệ đích</label>
            <select
              className="w-full h-9 px-3 bg-surface-container-low rounded-sm border border-outline-variant text-sm"
              value={shelfId}
              onChange={(e) => setShelfId(e.target.value)}
            >
              <option value="">Bỏ gán kệ</option>
              {shelves.map((s) => (
                <option key={s.documentId} value={s.documentId}>
                  {s.code}{s.zone ? ` — ${s.zone}` : ''}{s.floor ? ` (${s.floor})` : ''}
                </option>
              ))}
            </select>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="h-9 px-4 bg-surface-container-low rounded-sm text-sm">
              Hủy
            </button>
            <button
              type="button"
              onClick={() => onConfirm(shelfId || null)}
              className="h-9 px-5 bg-primary text-on-primary rounded-sm text-sm font-semibold"
            >
              Xác nhận chuyển kệ
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function Section4({
  createOpen,
  onCloseCreate,
  editingCopy,
  onCloseEdit,
  historyCopy,
  onCloseHistory,
  moveShelfOpen,
  onCloseMoveShelf,
  options,
  onSaved,
  onConfirmMoveShelf,
}) {
  return (
    <>
      {createOpen && (
        <CreateCopyModal options={options} onClose={onCloseCreate} onSaved={onSaved} />
      )}
      {editingCopy && (
        <EditCopyModal copy={editingCopy} options={options} onClose={onCloseEdit} onSaved={onSaved} />
      )}
      {historyCopy && (
        <CopyHistoryModal copy={historyCopy} onClose={onCloseHistory} />
      )}
      {moveShelfOpen && (
        <MoveShelfModal shelves={options.shelves} onClose={onCloseMoveShelf} onConfirm={onConfirmMoveShelf} />
      )}
    </>
  );
}

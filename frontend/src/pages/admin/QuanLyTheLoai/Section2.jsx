import { useCallback, useEffect, useState } from 'react';
import { api } from '../../../lib/api';
import { useToast } from '../../../context/ToastContext';

const DDC_REFERENCE = [
  ['000 – 099', 'Khoa học máy tính, thông tin & tác phẩm tổng quát', 'Lập trình, hệ thống, bách khoa toàn thư, báo chí'],
  ['100 – 199', 'Triết học & Tâm lý học', 'Tư duy, kỹ năng sống, tâm lý học ứng dụng, đạo đức học'],
  ['200 – 299', 'Tôn giáo', 'Lịch sử tôn giáo, tín ngưỡng, văn hóa tâm linh'],
  ['300 – 399', 'Khoa học xã hội & Pháp luật', 'Kinh tế, chính trị, giáo dục, luật pháp, xã hội học'],
  ['400 – 499', 'Ngôn ngữ học & Ngoại ngữ', 'Tiếng Việt, tiếng Anh (IELTS/TOEFL), từ điển ngôn ngữ'],
  ['500 – 599', 'Khoa học tự nhiên & Toán học', 'Toán cao cấp, vật lý, hóa học, sinh học'],
  ['600 – 699', 'Công nghệ & Khoa học ứng dụng', 'Kỹ thuật cơ khí, điện tử, y học, quản trị kinh doanh'],
  ['700 – 799', 'Nghệ thuật & Giải trí', 'Kiến trúc, hội họa, âm nhạc, nhiếp ảnh, thể thao'],
  ['800 – 899', 'Văn học & Tu từ học', 'Tiểu thuyết, truyện ngắn, thơ ca Việt Nam & thế giới'],
  ['900 – 999', 'Lịch sử & Địa lý', 'Lịch sử Việt Nam, lịch sử thế giới, địa lý học'],
];

function CategoryModal({ initial, shelves, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.code.trim() || !form.ddcCode.trim() || !form.name.trim()) {
      setError('Vui lòng nhập đầy đủ mã thể loại, mã DDC và tên thể loại.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        code: form.code.trim(),
        ddcCode: form.ddcCode.trim(),
        name: form.name.trim(),
        ddcClass: form.ddcClass.trim() || null,
        shelf: form.shelf || null,
        status: form.status || 'active',
        note: form.note.trim() || null,
      };
      if (form.documentId) {
        await api(`/categories/manage/${encodeURIComponent(form.documentId)}`, {
          method: 'PUT',
          body: { data: payload },
        });
        toast('Đã cập nhật thể loại');
      } else {
        await api('/categories/manage', {
          method: 'POST',
          body: { data: payload },
        });
        toast('Đã thêm thể loại mới');
      }
      onSaved();
    } catch (err) {
      setError(err.message || 'Không lưu được thể loại');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-inverse-surface/40 backdrop-blur-sm p-4">
      <div className="bg-surface-container-lowest w-full max-w-lg rounded-sm shadow-xl flex flex-col overflow-hidden">
        <div className="px-space-md py-3 bg-surface-container-low flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[20px]">create_new_folder</span>
            <span className="font-headline-sm text-headline-sm font-bold text-on-surface">
              {form.documentId ? 'Chỉnh sửa thể loại & Mã DDC' : 'Thêm thể loại & Mã DDC mới'}
            </span>
          </div>
          <button
            className="w-7 h-7 flex items-center justify-center text-on-surface-variant hover:text-error rounded-sm transition-colors"
            type="button"
            onClick={onClose}
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-space-md space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant font-semibold mb-1">
                Mã thể loại <span className="text-error">*</span>
              </label>
              <input
                className="w-full h-9 px-3 bg-surface-container-low text-on-surface font-code-md text-code-md rounded-sm focus:outline-none focus:ring-1 focus:ring-primary"
                value={form.code}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
                placeholder="VD: CAT004"
                required
              />
            </div>
            <div>
              <label className="block font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant font-semibold mb-1">
                Mã Khung Dewey (DDC) <span className="text-error">*</span>
              </label>
              <input
                className="w-full h-9 px-3 bg-surface-container-lowest text-on-surface font-code-md text-code-md rounded-sm shadow-inner border border-outline-variant focus:outline-none focus:ring-1 focus:ring-primary"
                value={form.ddcCode}
                onChange={(e) => setForm((f) => ({ ...f, ddcCode: e.target.value }))}
                placeholder="VD: 510"
                required
              />
            </div>
          </div>

          <div>
            <label className="block font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant font-semibold mb-1">
              Tên phân nhóm thể loại <span className="text-error">*</span>
            </label>
            <input
              className="w-full h-9 px-3 bg-surface-container-lowest text-on-surface font-body-md text-body-md rounded-sm shadow-inner border border-outline-variant focus:outline-none focus:ring-1 focus:ring-primary"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              placeholder="VD: Toán học ứng dụng"
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant font-semibold mb-1">
                Đại lớp chuẩn DDC
              </label>
              <input
                className="w-full h-9 px-3 bg-surface-container-lowest text-on-surface font-body-md text-body-md rounded-sm shadow-inner border border-outline-variant focus:outline-none focus:ring-1 focus:ring-primary"
                value={form.ddcClass}
                onChange={(e) => setForm((f) => ({ ...f, ddcClass: e.target.value }))}
                placeholder="VD: Khoa học tự nhiên"
              />
            </div>
            <div>
              <label className="block font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant font-semibold mb-1">
                Vị trí kệ lưu kho
              </label>
              <select
                className="w-full h-9 px-3 bg-surface-container-lowest text-on-surface font-body-md text-body-md rounded-sm shadow-inner border border-outline-variant focus:outline-none cursor-pointer"
                value={form.shelf}
                onChange={(e) => setForm((f) => ({ ...f, shelf: e.target.value }))}
              >
                <option value="">Chưa gán kệ</option>
                {shelves.map((s) => (
                  <option key={s.documentId} value={s.documentId}>
                    {s.code}{s.zone ? ` — ${s.zone}` : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant font-semibold mb-1">
              Trạng thái
            </label>
            <select
              className="w-full h-9 px-3 bg-surface-container-lowest text-on-surface font-body-md text-body-md rounded-sm shadow-inner border border-outline-variant focus:outline-none cursor-pointer"
              value={form.status}
              onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
            >
              <option value="active">Đang lưu hành</option>
              <option value="inactive">Ngừng sử dụng</option>
            </select>
          </div>

          <div>
            <label className="block font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant font-semibold mb-1">
              Ghi chú biên mục & Phạm vi tài liệu
            </label>
            <textarea
              className="w-full p-2 bg-surface-container-lowest text-on-surface font-body-md text-body-md rounded-sm shadow-inner border border-outline-variant focus:outline-none focus:ring-1 focus:ring-primary"
              rows={2}
              value={form.note}
              onChange={(e) => setForm((f) => ({ ...f, note: e.target.value }))}
              placeholder="Mô tả phạm vi các ấn phẩm thuộc thể loại này..."
            />
          </div>

          {error && <p role="alert" className="text-sm text-error bg-error-container/60 p-2 rounded-sm">{error}</p>}

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              className="h-9 px-4 bg-surface-container-low text-on-surface-variant hover:bg-surface-container font-label-md text-label-md rounded-sm transition-colors"
              type="button"
              onClick={onClose}
              disabled={saving}
            >
              Hủy bỏ
            </button>
            <button
              className="h-9 px-5 bg-primary-container text-on-primary hover:bg-primary font-label-md text-label-md font-semibold rounded-sm shadow-sm transition-colors disabled:opacity-50"
              type="submit"
              disabled={saving}
            >
              {saving ? 'Đang lưu...' : 'Lưu thể loại'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ShelfManagerModal({ onClose, onChanged }) {
  const toast = useToast();
  const [shelves, setShelves] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ documentId: '', code: '', zone: '', floor: '', description: '' });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const loadShelves = useCallback(() => api('/shelfs/manage')
    .then((res) => { setShelves(res.data || []); })
    .catch((e) => { setError(e.message); })
    .finally(() => { setLoading(false); }), []);

  const reloadShelves = () => {
    setLoading(true);
    return loadShelves();
  };

  useEffect(() => {
    loadShelves();
  }, [loadShelves]);

  const resetForm = () => setForm({ documentId: '', code: '', zone: '', floor: '', description: '' });

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    if (!form.code.trim()) {
      setError('Vui lòng nhập mã kệ sách');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        code: form.code.trim(),
        zone: form.zone.trim() || null,
        floor: form.floor.trim() || null,
        description: form.description.trim() || null,
      };
      if (form.documentId) {
        await api(`/shelfs/manage/${encodeURIComponent(form.documentId)}`, {
          method: 'PUT',
          body: { data: payload },
        });
        toast('Đã cập nhật kệ sách');
      } else {
        await api('/shelfs/manage', {
          method: 'POST',
          body: { data: payload },
        });
        toast('Đã thêm kệ sách mới');
      }
      resetForm();
      await reloadShelves();
      onChanged();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (shelf) => {
    if (!window.confirm(`Xóa kệ sách ${shelf.code}?`)) return;
    try {
      await api(`/shelfs/manage/${encodeURIComponent(shelf.documentId)}`, { method: 'DELETE' });
      toast('Đã xóa kệ sách');
      await reloadShelves();
      onChanged();
    } catch (err) {
      toast(err.message || 'Không thể xóa kệ sách');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-inverse-surface/40 backdrop-blur-sm p-4">
      <div className="bg-surface-container-lowest w-full max-w-3xl rounded-sm shadow-xl flex flex-col max-h-[90vh] overflow-hidden">
        <div className="px-space-md py-3 bg-surface-container-low flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-primary text-[20px]">shelves</span>
            <span className="font-headline-sm text-headline-sm font-bold text-on-surface">
              Quản lý Kệ sách & Khu vực lưu kho
            </span>
          </div>
          <button
            className="w-7 h-7 flex items-center justify-center text-on-surface-variant hover:text-error rounded-sm transition-colors"
            type="button"
            onClick={onClose}
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <div className="p-space-md space-y-4 overflow-y-auto">
          <form onSubmit={handleSave} className="bg-surface-container-low p-3 rounded-sm space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                className="h-9 px-3 bg-surface-container-lowest rounded-sm border border-outline-variant text-sm"
                placeholder="Mã kệ * (VD: CN-02)"
                value={form.code}
                onChange={(e) => setForm((f) => ({ ...f, code: e.target.value }))}
                required
              />
              <input
                className="h-9 px-3 bg-surface-container-lowest rounded-sm border border-outline-variant text-sm"
                placeholder="Khu vực (VD: Khu B)"
                value={form.zone}
                onChange={(e) => setForm((f) => ({ ...f, zone: e.target.value }))}
              />
              <input
                className="h-9 px-3 bg-surface-container-lowest rounded-sm border border-outline-variant text-sm"
                placeholder="Tầng (VD: Tầng 2)"
                value={form.floor}
                onChange={(e) => setForm((f) => ({ ...f, floor: e.target.value }))}
              />
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                className="flex-1 h-9 px-3 bg-surface-container-lowest rounded-sm border border-outline-variant text-sm"
                placeholder="Mô tả chi tiết vị trí kệ..."
                value={form.description}
                onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              />
              <div className="flex gap-2">
                {form.documentId && (
                  <button
                    type="button"
                    onClick={resetForm}
                    className="h-9 px-3 bg-surface-container text-on-surface rounded-sm text-sm"
                  >
                    Hủy sửa
                  </button>
                )}
                <button
                  type="submit"
                  disabled={saving}
                  className="h-9 px-4 bg-primary text-on-primary rounded-sm text-sm font-semibold disabled:opacity-50"
                >
                  {saving ? 'Đang lưu...' : form.documentId ? 'Cập nhật kệ' : 'Thêm kệ'}
                </button>
              </div>
            </div>
            {error && <p className="text-sm text-error">{error}</p>}
          </form>

          <div className="overflow-x-auto border border-surface-container rounded-sm">
            <table className="w-full text-left text-sm">
              <thead className="bg-surface-container-low text-on-surface-variant">
                <tr>
                  <th className="p-2.5">Mã kệ</th>
                  <th className="p-2.5">Khu / Tầng</th>
                  <th className="p-2.5">Mô tả</th>
                  <th className="p-2.5 text-right">Thể loại / Đầu sách / Bản sao</th>
                  <th className="p-2.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-surface-container">
                {loading && <tr><td colSpan={5} className="p-4 text-center">Đang tải...</td></tr>}
                {!loading && shelves.length === 0 && <tr><td colSpan={5} className="p-4 text-center">Chưa có kệ sách</td></tr>}
                {!loading && shelves.map((s) => (
                  <tr key={s.documentId} className="hover:bg-surface-container-low/50">
                    <td className="p-2.5 font-semibold text-primary font-code-md">{s.code}</td>
                    <td className="p-2.5">{[s.zone, s.floor].filter(Boolean).join(' · ') || '—'}</td>
                    <td className="p-2.5 text-on-surface-variant">{s.description || '—'}</td>
                    <td className="p-2.5 text-right font-code-md">
                      {s.categoryCount} / {s.bookCount} / {s.copyCount}
                    </td>
                    <td className="p-2.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setForm({
                          documentId: s.documentId,
                          code: s.code,
                          zone: s.zone,
                          floor: s.floor,
                          description: s.description,
                        })}
                        className="text-primary hover:underline mr-2"
                      >
                        Sửa
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(s)}
                        className="text-error hover:underline"
                      >
                        Xóa
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

function DdcGuideModal({ onClose }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-inverse-surface/40 backdrop-blur-sm p-4">
      <div className="bg-surface-container-lowest w-full max-w-2xl rounded-sm shadow-xl flex flex-col max-h-[85vh] overflow-hidden">
        <div className="px-space-md py-3 bg-surface-container-low flex items-center justify-between">
          <span className="font-headline-sm text-headline-sm font-bold text-on-surface">
            Bảng tra cứu 10 Đại lớp Phân loại Thập phân Dewey (DDC 23)
          </span>
          <button
            className="w-7 h-7 flex items-center justify-center text-on-surface-variant hover:text-error rounded-sm"
            type="button"
            onClick={onClose}
          >
            <span className="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>
        <div className="p-space-md overflow-y-auto divide-y divide-surface-container text-sm">
          {DDC_REFERENCE.map(([range, title, desc]) => (
            <div key={range} className="py-2.5 flex flex-col sm:flex-row sm:items-center gap-2">
              <span className="font-code-md font-bold text-primary bg-surface-container px-2 py-1 rounded-sm w-28 shrink-0 text-center">
                {range}
              </span>
              <div>
                <div className="font-semibold text-on-surface">{title}</div>
                <div className="text-on-surface-variant text-xs">{desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function Section2({
  editingCategory,
  onCloseCategory,
  shelves,
  onSavedCategory,
  showShelfModal,
  onCloseShelfModal,
  onShelvesChanged,
  showDdcGuide,
  onCloseDdcGuide,
}) {
  return (
    <>
      {editingCategory && (
        <CategoryModal
          initial={editingCategory}
          shelves={shelves}
          onClose={onCloseCategory}
          onSaved={onSavedCategory}
        />
      )}
      {showShelfModal && (
        <ShelfManagerModal
          onClose={onCloseShelfModal}
          onChanged={onShelvesChanged}
        />
      )}
      {showDdcGuide && <DdcGuideModal onClose={onCloseDdcGuide} />}
    </>
  );
}

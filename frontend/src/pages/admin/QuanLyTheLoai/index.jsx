import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, qs } from '../../../lib/api';
import { useToast } from '../../../context/ToastContext';
import QuanLyTheLoai from './QuanLyTheLoai';
import Section2 from './Section2';

export default function QuanLyTheLoaiPage() {
  const toast = useToast();
  const navigate = useNavigate();

  const [filters, setFilters] = useState({ q: '', status: '', shelf: '', ddcGroup: '' });
  const [rows, setRows] = useState([]);
  const [shelves, setShelves] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editingCategory, setEditingCategory] = useState(null);
  const [showShelfModal, setShowShelfModal] = useState(false);
  const [showDdcGuide, setShowDdcGuide] = useState(false);

  const loadData = useCallback(() => {
    const query = {};
    if (filters.q.trim()) query.q = filters.q.trim();
    if (filters.status) query.status = filters.status;
    if (filters.shelf) query.shelf = filters.shelf;
    if (filters.ddcGroup) query.ddcGroup = filters.ddcGroup;
    return api(`/categories/manage?${qs(query)}`)
      .then((res) => {
        setRows(res.data || []);
        setSummary(res.summary || null);
        setShelves(res.shelves || []);
      })
      .catch((e) => { setError(e.message || 'Không tải được danh sách thể loại'); })
      .finally(() => { setLoading(false); });
  }, [filters]);

  const reloadData = () => {
    setLoading(true);
    setError('');
    return loadData();
  };

  const changeFilters = (update) => {
    const next = typeof update === 'function' ? update(filters) : update;
    if (next === filters) return;
    setFilters(next);
    setLoading(true);
    setError('');
  };

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreateCategory = () => {
    const nextNum = (summary?.totalCategories || rows.length) + 1;
    setEditingCategory({
      code: `CAT${String(nextNum).padStart(3, '0')}`,
      ddcCode: '',
      name: '',
      ddcClass: '',
      shelf: '',
      status: 'active',
      note: '',
    });
  };

  const handleDeleteCategory = async (cat) => {
    if (!window.confirm(`Xóa thể loại "${cat.name}" (${cat.code})?`)) return;
    try {
      await api(`/categories/manage/${encodeURIComponent(cat.documentId)}`, { method: 'DELETE' });
      toast('Đã xóa thể loại');
      reloadData();
    } catch (e) {
      toast(e.message || 'Không thể xóa thể loại');
    }
  };

  const handleExportCsv = () => {
    if (!rows.length) {
      toast('Không có dữ liệu để xuất');
      return;
    }
    const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const headers = ['Mã thể loại', 'Mã DDC', 'Tên thể loại', 'Đại lớp DDC', 'Kệ sách', 'Số đầu sách', 'Tổng bản sao', 'Trạng thái', 'Ghi chú'];
    const lines = [
      headers.map(cell).join(','),
      ...rows.map((r) => [
        r.code,
        r.ddcCode,
        r.name,
        r.ddcClass,
        r.shelf ? `${r.shelf.code}${r.shelf.zone ? ` (${r.shelf.zone})` : ''}` : '',
        r.bookCount,
        r.copyCount,
        r.status === 'active' ? 'Đang lưu hành' : 'Ngừng sử dụng',
        r.note,
      ].map(cell).join(',')),
    ];
    const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `danh-muc-the-loai-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast(`Đã xuất ${rows.length} thể loại ra CSV`);
  };

  return (
    <main className="relative pt-16 bg-surface min-h-screen">
      <div className="flex flex-col w-full">
        <QuanLyTheLoai
          filters={filters}
          setFilters={changeFilters}
          rows={rows}
          shelves={shelves}
          summary={summary}
          loading={loading}
          error={error}
          onReload={reloadData}
          onCreate={openCreateCategory}
          onEdit={(cat) => setEditingCategory({
            documentId: cat.documentId,
            code: cat.code,
            ddcCode: cat.ddcCode,
            name: cat.name,
            ddcClass: cat.ddcClass || '',
            shelf: cat.shelf?.documentId || '',
            status: cat.status || 'active',
            note: cat.note || '',
          })}
          onDelete={handleDeleteCategory}
          onViewBooks={(cat) => navigate(`/quan-ly-dau-sach?category=${encodeURIComponent(cat.documentId)}`)}
          onExport={handleExportCsv}
          onOpenShelves={() => setShowShelfModal(true)}
          onOpenDdcGuide={() => setShowDdcGuide(true)}
        />
        <Section2
          editingCategory={editingCategory}
          onCloseCategory={() => setEditingCategory(null)}
          shelves={shelves}
          onSavedCategory={() => {
            setEditingCategory(null);
            reloadData();
          }}
          showShelfModal={showShelfModal}
          onCloseShelfModal={() => setShowShelfModal(false)}
          onShelvesChanged={reloadData}
          showDdcGuide={showDdcGuide}
          onCloseDdcGuide={() => setShowDdcGuide(false)}
        />
      </div>
    </main>
  );
}

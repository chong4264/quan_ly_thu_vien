import { useCallback, useEffect, useRef, useState } from 'react';
import { api, qs } from '../../../lib/api';
import { useToast } from '../../../context/ToastContext';
import QuanLyBanSao from './QuanLyBanSao';
import Section2 from './Section2';
import Section3 from './Section3';
import Section4 from './Section4';
import BookGroups from './BookGroups';

const DEFAULT_FILTERS = {
  q: '',
  shelf: '',
  condition: '',
  circulationStatus: '',
};

export default function QuanLyBanSaoPage() {
  const toast = useToast();
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [rows, setRows] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pageSize: 10, total: 0, pageCount: 1 });
  const [summary, setSummary] = useState({ total: 0, available: 0, borrowed: 0, processing: 0, lost: 0, damaged: 0 });
  const [options, setOptions] = useState({ books: [], shelves: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState([]);
  const [activeBook, setActiveBook] = useState(null);
  const requestVersion = useRef(0);

  const openBook = (book) => {
    requestVersion.current++;
    setLoading(true);
    setActiveBook(book);
    setRows([]);
    setPage(1);
    setSelected([]);
  };

  const [createOpen, setCreateOpen] = useState(false);
  const [editingCopy, setEditingCopy] = useState(null);
  const [historyCopy, setHistoryCopy] = useState(null);
  const [moveShelfOpen, setMoveShelfOpen] = useState(false);

  const loadOptions = useCallback(async () => {
    try {
      const res = await api('/copies/manage/options');
      setOptions({ books: res.books || [], shelves: res.shelves || [] });
    } catch {
      // ignore initial options error
    }
  }, []);

  const loadCopies = useCallback(async () => {
    const version = ++requestVersion.current;
    setLoading(true);
    setError('');
    try {
      const query = { page, pageSize };
      if (activeBook) query.book = activeBook.documentId;
      else query.group = 'book';
      if (filters.q.trim()) query.q = filters.q.trim();
      if (filters.shelf) query.shelf = filters.shelf;
      if (filters.condition) query.condition = filters.condition;
      if (filters.circulationStatus) query.circulationStatus = filters.circulationStatus;
      const res = await api(`/copies/manage?${qs(query)}`);
      if (version !== requestVersion.current) return;
      setRows(res.data || []);
      if (res.summary) setSummary(res.summary);
      if (res.meta?.pagination) setPagination(res.meta.pagination);
    } catch (e) {
      if (version !== requestVersion.current) return;
      setRows([]);
      setError(e.message || 'Không tải được danh sách bản sao');
    } finally {
      if (version === requestVersion.current) setLoading(false);
    }
  }, [filters, page, pageSize, activeBook]);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => { if (active) loadOptions(); });
    return () => { active = false; };
  }, [loadOptions]);

  useEffect(() => {
    let active = true;
    const cancelRequest = () => { requestVersion.current++; };
    Promise.resolve().then(() => { if (active) loadCopies(); });
    return () => { active = false; cancelRequest(); };
  }, [loadCopies]);

  const updateFilter = (key, value) => {
    setPage(1);
    setSelected([]);
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const resetFilters = () => {
    setPage(1);
    setSelected([]);
    setFilters(DEFAULT_FILTERS);
  };

  const printBarcodes = (items) => {
    if (!items.length) {
      toast('Vui lòng chọn ít nhất một bản sao để in nhãn');
      return;
    }
    const w = window.open('', '_blank');
    if (!w) {
      toast('Trình duyệt đang chặn cửa sổ in. Hãy cho phép pop-up.');
      return;
    }
    const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const cards = items.map((c) => `
      <div class="label">
        <div class="title">${esc(c.book?.title || 'Tài liệu thư viện')}</div>
        <div class="acc">ĐKCB: <strong>${esc(c.accessionNo)}</strong></div>
        <div class="bars">||||||||||||||||||||||||||||||||||||</div>
        <div class="code">${esc(c.barcode)}</div>
        <div class="shelf">${esc(c.shelf?.code ? `Kệ: ${c.shelf.code}` : '')}</div>
      </div>
    `).join('');
    w.document.write(`
      <html><head><meta charset="utf-8"><title>In nhãn mã vạch bản sao</title>
      <style>
        body{font-family:Arial,sans-serif;padding:16px}
        .grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
        .label{border:1px dashed #666;padding:10px;border-radius:4px;text-align:center;page-break-inside:avoid}
        .title{font-size:11px;font-weight:bold;margin-bottom:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
        .acc{font-size:12px;margin-bottom:4px}
        .bars{font-family:monospace;letter-spacing:1px;font-size:18px;font-weight:bold;line-height:1}
        .code{font-family:monospace;font-size:12px;margin-top:4px}
        .shelf{font-size:10px;color:#444;margin-top:2px}
      </style></head>
      <body><div class="grid">${cards}</div></body></html>
    `);
    w.document.close();
    w.focus();
    w.print();
  };

  const exportCsv = async () => {
    try {
      const query = { page: 1, pageSize: 100 };
      if (activeBook) query.book = activeBook.documentId;
      if (filters.q.trim()) query.q = filters.q.trim();
      if (filters.shelf) query.shelf = filters.shelf;
      if (filters.condition) query.condition = filters.condition;
      if (filters.circulationStatus) query.circulationStatus = filters.circulationStatus;
      const first = await api(`/copies/manage?${qs(query)}`);
      const all = [...(first.data || [])];
      const pages = first.meta?.pagination?.pageCount || 1;
      for (let p = 2; p <= pages; p++) {
        const next = await api(`/copies/manage?${qs({ ...query, page: p })}`);
        all.push(...(next.data || []));
      }
      const cell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const header = ['Mã ĐKCB', 'Barcode', 'Đầu sách', 'Tác giả', 'ISBN', 'Kệ sách', 'Tình trạng', 'Trạng thái lưu thông', 'Ngày nhập'].map(cell).join(',');
      const lines = [
        header,
        ...all.map((c) => [
          c.accessionNo,
          c.barcode,
          c.book?.title || '',
          c.book?.author || '',
          c.book?.isbn || '',
          c.shelf?.code || '',
          c.condition,
          c.circulationStatus,
          c.importedAt || '',
        ].map(cell).join(',')),
      ];
      const blob = new Blob(['\ufeff' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `kiem-ke-ban-sao-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast(`Đã xuất ${all.length} bản sao ra CSV`);
    } catch (e) {
      toast(e.message || 'Không xuất được danh sách kiểm kê');
    }
  };

  const runBulk = async (action, extra = {}) => {
    if (!selected.length) return;
    try {
      const res = await api('/copies/manage/bulk', {
        method: 'POST',
        body: { ids: selected, action, ...extra },
      });
      const okCount = res.updated?.length || 0;
      const skipCount = res.skipped?.length || 0;
      toast(`Đã cập nhật ${okCount} bản sao${skipCount ? ` (bỏ qua ${skipCount} bản sao đang mượn)` : ''}`);
      setSelected([]);
      loadCopies();
    } catch (e) {
      toast(e.message || 'Thao tác hàng loạt thất bại');
    }
  };

  const reportIssue = async (copy) => {
    if (copy.circulationStatus === 'lost') {
      if (!window.confirm(`Khôi phục trạng thái bản sao ${copy.accessionNo} về Sẵn sàng trên kệ?`)) return;
      try {
        await api(`/copies/manage/${encodeURIComponent(copy.documentId)}`, {
          method: 'PUT',
          body: { data: { circulationStatus: 'available', condition: copy.condition === 'damaged' ? 'worn' : copy.condition } },
        });
        toast('Đã khôi phục bản sao');
        loadCopies();
      } catch (e) {
        toast(e.message || 'Không khôi phục được trạng thái');
      }
      return;
    }

    if (!window.confirm(`Đánh dấu bản sao ${copy.accessionNo} là hư hỏng / cần xử lý?`)) return;
    try {
      await api(`/copies/manage/${encodeURIComponent(copy.documentId)}`, {
        method: 'PUT',
        body: {
          data: {
            condition: 'damaged',
            ...(copy.circulationStatus !== 'borrowed' ? { circulationStatus: 'processing' } : {}),
          },
        },
      });
      toast('Đã ghi nhận tình trạng hư hỏng');
      loadCopies();
    } catch (e) {
      toast(e.message || 'Không cập nhật được bản sao');
    }
  };

  const deleteCopy = async (copy) => {
    if (!window.confirm(`Xóa bản sao ${copy.accessionNo}?`)) return;
    try {
      await api(`/copies/manage/${encodeURIComponent(copy.documentId)}`, { method: 'DELETE' });
      toast('Đã xóa bản sao');
      setSelected((prev) => prev.filter((id) => id !== copy.documentId));
      loadCopies();
    } catch (e) {
      toast(e.message || 'Không thể xóa bản sao');
    }
  };

  const selectedItems = rows.filter((r) => selected.includes(r.documentId));

  return (
    <main className="relative pt-16 bg-surface min-h-screen">
      <div className="flex flex-col w-full">
        <QuanLyBanSao
          summary={summary}
          filters={filters}
          shelves={options.shelves}
          onFilterChange={updateFilter}
          onReset={resetFilters}
          onExportCsv={exportCsv}
          onPrintSelected={() => activeBook ? printBarcodes(selectedItems.length ? selectedItems : rows) : toast('Chọn một đầu sách để xem và in nhãn bản sao')}
          onOpenCreate={() => setCreateOpen(true)}
        />
        {activeBook && <div className="px-space-xl py-4 flex items-center gap-4"><button className="text-primary underline" onClick={() => openBook(null)}>← Danh sách đầu sách</button><h2 className="font-semibold text-lg">Bản sao của {activeBook.title}</h2></div>}
        {activeBook && <Section2
          selectedCount={selected.length}
          onClear={() => setSelected([])}
          onPrintBarcodes={() => printBarcodes(selectedItems)}
          onMoveShelf={() => setMoveShelfOpen(true)}
          onMarkProcessing={() => runBulk('mark_processing')}
          onMarkAvailable={() => runBulk('mark_available')}
          onMarkDamaged={() => {
            if (window.confirm(`Báo hỏng ${selected.length} bản sao đã chọn?`)) {
              runBulk('mark_damaged');
            }
          }}
        />}
        {!activeBook ? <BookGroups rows={rows} loading={loading} error={error} pagination={pagination} onOpen={openBook} onPageChange={setPage} onReload={loadCopies} /> : <Section3
          rows={rows}
          loading={loading}
          error={error}
          pagination={pagination}
          pageSize={pageSize}
          selected={selected}
          setSelected={setSelected}
          onPageChange={(n) => { setSelected([]); setPage(n); }}
          onPageSizeChange={(n) => {
            setSelected([]);
            setPageSize(n);
            setPage(1);
          }}
          onReload={loadCopies}
          onViewHistory={(copy) => setHistoryCopy(copy)}
          onPrintBarcode={(copy) => printBarcodes([copy])}
          onEdit={(copy) => setEditingCopy(copy)}
          onReportIssue={reportIssue}
          onDelete={deleteCopy}
        />}
        <Section4
          createOpen={createOpen}
          onCloseCreate={() => setCreateOpen(false)}
          editingCopy={editingCopy}
          onCloseEdit={() => setEditingCopy(null)}
          historyCopy={historyCopy}
          onCloseHistory={() => setHistoryCopy(null)}
          moveShelfOpen={moveShelfOpen}
          onCloseMoveShelf={() => setMoveShelfOpen(false)}
          options={options}
          onSaved={() => {
            setCreateOpen(false);
            setEditingCopy(null);
            loadCopies();
          }}
          onConfirmMoveShelf={(shelfId) => {
            setMoveShelfOpen(false);
            runBulk('move_shelf', { shelfId });
          }}
        />
      </div>
    </main>
  );
}

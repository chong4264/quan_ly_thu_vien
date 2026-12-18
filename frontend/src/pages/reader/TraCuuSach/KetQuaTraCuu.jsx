import { useEffect, useState } from 'react';
import { api, qs } from '../../../lib/api';
import BookCard from './BookCard';

const SORTS = [['newest', 'Mới nhập trước'], ['title', 'Tên sách A → Z'], ['year', 'Năm xuất bản mới nhất']];
const GRID = 'grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-space-md';

export default function KetQuaTraCuu({ params, refresh, onChange }) {
  const searching = !!(params.q || params.category || params.language || params.available);
  const query = qs({ q: params.q, category: params.category, language: params.language,
    available: params.available ? '1' : '0', sort: params.sort, page: params.page, pageSize: 12 });
  const key = `${query}|${refresh}`;
  const [result, setResult] = useState(null);
  const loading = result?.key !== key;
  useEffect(() => {
    let active = true;
    api(`/books/search?${query}`).then((data) => {
      if (active) setResult({ key, books: data.data || [], pagination: data.meta?.pagination, error: '' });
    }).catch((error) => {
      if (active) setResult({ key, books: [], error: error.message });
    });
    return () => { active = false; };
  }, [query, key]);
  const pg = !loading ? result?.pagination : null;
  const error = !loading ? result?.error : '';

  return <section className="flex flex-col gap-space-md" aria-label="Kết quả tra cứu" aria-busy={loading}>
    <div className="flex flex-wrap items-center justify-between gap-space-sm pb-space-xs">
      <div className="flex items-center gap-space-sm">
        <span className="w-2.5 h-6 bg-primary-container rounded-sm" />
        <h3 className="font-headline-md text-headline-md font-bold text-on-surface">{searching ? 'Kết quả tra cứu' : 'Danh mục sách'}</h3>
        {pg && <span role="status" className="text-sm bg-secondary-fixed text-on-secondary-container px-2 py-1 rounded-sm">{pg.total} đầu sách</span>}
      </div>
      <select aria-label="Sắp xếp sách" className="h-9 px-3 bg-surface-container-low rounded-sm text-on-surface" value={params.sort} onChange={(e) => onChange({ sort: e.target.value })}>
        {SORTS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select>
    </div>
    {error && <p role="alert" className="text-error">{error} <button type="button" className="underline" onClick={() => onChange({ page: params.page })}>Thử lại</button></p>}
    {loading ? <div className={GRID} role="status" aria-label="Đang tải sách">
      {Array.from({ length: 4 }, (_, i) => <div key={i} className="bg-surface-container-lowest rounded-xl overflow-hidden animate-pulse"><div className="aspect-[3/4] bg-surface-container" /><div className="p-4 h-20 bg-surface-container-low" /></div>)}
    </div> : result.books.length ? <div className={GRID}>{result.books.map((book) => <BookCard key={book.documentId} book={book} />)}</div> : !error &&
      <div className="bg-surface-container-lowest rounded-xl shadow-sm p-space-xl text-center text-on-surface-variant space-y-3">
        <p>Không tìm thấy sách phù hợp. Thử đổi từ khóa hoặc bỏ bớt bộ lọc.</p>
        {params.available && <button type="button" className="text-primary underline" onClick={() => onChange({ available: false })}>Hiện cả sách chưa có bản sẵn sàng</button>}
      </div>}
    {pg && pg.pageCount > 1 && <nav aria-label="Phân trang kết quả" className="flex items-center justify-center gap-4 pt-3">
      <button type="button" disabled={pg.page <= 1} onClick={() => onChange({ page: pg.page - 1 })} className="px-4 py-2 bg-surface-container-low rounded-sm disabled:opacity-40">Trước</button>
      <span>Trang {pg.page} / {pg.pageCount}</span>
      <button type="button" disabled={pg.page >= pg.pageCount} onClick={() => onChange({ page: pg.page + 1 })} className="px-4 py-2 bg-surface-container-low rounded-sm disabled:opacity-40">Sau</button>
    </nav>}
  </section>;
}

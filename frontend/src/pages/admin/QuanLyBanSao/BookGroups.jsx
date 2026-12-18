export default function BookGroups({ rows, loading, error, pagination, onOpen, onPageChange, onReload }) {
  return <section className="px-space-xl pb-space-lg space-y-3" aria-label="Bản sao theo đầu sách">
    <p className="text-sm text-on-surface-variant">Mỗi dòng là một đầu sách. Chọn tên sách để xem và quản lý từng bản sao. Số lượng hiển thị theo bộ lọc hiện tại.</p>
    {error && <p role="alert" className="text-error">{error} <button onClick={onReload} className="underline">Thử lại</button></p>}
    <div className="overflow-x-auto bg-surface-container-lowest shadow-sm">
      <table className="w-full text-left text-sm">
        <thead className="bg-surface-container-low"><tr>{['Đầu sách / Tác giả', 'ISBN', 'Tổng bản sao', 'Sẵn sàng', 'Đang mượn', 'Đang xử lý', 'Mất', 'Thao tác'].map(label => <th key={label} className="p-4">{label}</th>)}</tr></thead>
        <tbody>{loading ? <tr><td colSpan={8} className="p-8 text-center">Đang tải đầu sách…</td></tr> : error ? null : rows.length ? rows.map(book => <tr key={book.documentId} className="border-t border-surface-container hover:bg-surface-container-low">
          <td className="p-4"><button onClick={() => onOpen(book)} className="text-primary font-semibold text-base text-left hover:underline">{book.title}</button><p className="mt-1 text-on-surface-variant">{book.author}</p></td>
          <td className="p-4">{book.isbn || '—'}</td><td className="p-4 font-semibold">{book.total}</td><td className="p-4">{book.available}</td><td className="p-4">{book.borrowed}</td><td className="p-4">{book.processing}</td><td className="p-4">{book.lost}</td>
          <td className="p-4"><button onClick={() => onOpen(book)} className="text-primary underline whitespace-nowrap">Xem bản sao</button></td>
        </tr>) : <tr><td colSpan={8} className="p-8 text-center">Không có đầu sách phù hợp.</td></tr>}</tbody>
      </table>
      <nav aria-label="Phân trang đầu sách" className="p-4 flex justify-between items-center border-t border-surface-container">
        <span>Trang {pagination.page} / {pagination.pageCount} · {pagination.total} đầu sách</span>
        <div className="flex gap-3"><button disabled={loading || pagination.page <= 1} onClick={() => onPageChange(pagination.page - 1)} className="px-3 py-2 bg-surface-container-low disabled:opacity-50">Trước</button><button disabled={loading || pagination.page >= pagination.pageCount} onClick={() => onPageChange(pagination.page + 1)} className="px-3 py-2 bg-surface-container-low disabled:opacity-50">Sau</button></div>
      </nav>
    </div>
  </section>;
}

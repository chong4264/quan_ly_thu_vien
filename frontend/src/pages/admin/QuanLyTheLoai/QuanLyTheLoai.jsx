import { useState } from 'react';

const DDC_CLASSES = [
  ['0', '000 – Tin học, thông tin & tổng quát'],
  ['1', '100 – Triết học & Tâm lý học'],
  ['2', '200 – Tôn giáo'],
  ['3', '300 – Khoa học xã hội & Pháp luật'],
  ['4', '400 – Ngôn ngữ học & Ngoại ngữ'],
  ['5', '500 – Khoa học tự nhiên & Toán học'],
  ['6', '600 – Công nghệ & Khoa học ứng dụng'],
  ['7', '700 – Nghệ thuật & Giải trí'],
  ['8', '800 – Văn học & Tu từ học'],
  ['9', '900 – Lịch sử & Địa lý'],
];

export default function QuanLyTheLoai({
  filters,
  setFilters,
  rows,
  shelves,
  summary,
  loading,
  error,
  onReload,
  onCreate,
  onEdit,
  onDelete,
  onViewBooks,
  onExport,
  onOpenShelves,
  onOpenDdcGuide,
}) {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pagedRows = rows.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const updateFilter = (key, value) => {
    setPage(1);
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const resetFilters = () => {
    setPage(1);
    setFilters({ q: '', status: '', shelf: '', ddcGroup: '' });
  };

  const classifiedPct = summary?.totalBooks
    ? Math.round((summary.classifiedBooks / summary.totalBooks) * 1000) / 10
    : 0;

  return (
    <div className="px-space-lg py-space-md bg-surface-container-low flex flex-col gap-space-md">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-space-md">
        <div>
          <div className="flex items-center gap-space-xs text-on-surface-variant font-label-sm text-label-sm uppercase tracking-wider mb-1">
            <span>Biên mục & Tài liệu</span>
            <span className="material-symbols-outlined text-[14px]">chevron_right</span>
            <span className="text-primary font-semibold">Khung phân loại DDC & Kệ sách</span>
          </div>
          <h1 className="font-headline-lg text-headline-lg text-on-surface font-bold tracking-tight">
            Quản lý thể loại & Khung phân loại DDC
          </h1>
          <p className="font-body-md text-body-md text-on-surface-variant mt-0.5">
            Quản lý danh mục thể loại theo chuẩn Thập phân Dewey (DDC) và phân bổ kệ lưu kho của thư viện
          </p>
        </div>
        <div className="flex items-center flex-wrap gap-2">
          <button
            className="h-9 px-3 bg-surface-container-lowest text-on-surface hover:bg-surface-container font-label-md text-label-md rounded-sm shadow-sm transition-colors flex items-center gap-1.5"
            type="button"
            onClick={onOpenShelves}
          >
            <span className="material-symbols-outlined text-[18px] text-tertiary">shelves</span>
            <span>Quản lý kệ sách ({summary?.totalShelves ?? shelves.length})</span>
          </button>
          <button
            className="h-9 px-3 bg-surface-container-lowest text-on-surface hover:bg-surface-container font-label-md text-label-md rounded-sm shadow-sm transition-colors flex items-center gap-1.5"
            type="button"
            onClick={onExport}
          >
            <span className="material-symbols-outlined text-[18px]">file_download</span>
            <span>Xuất danh mục CSV</span>
          </button>
          <button
            className="h-9 px-3.5 bg-primary-container text-on-primary hover:bg-primary font-label-md text-label-md font-semibold rounded-sm shadow-sm transition-colors flex items-center gap-1.5"
            type="button"
            onClick={onCreate}
          >
            <span className="material-symbols-outlined text-[18px]">add_circle</span>
            <span>Thêm thể loại mới</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-space-md">
        <div className="bg-surface-container-lowest p-space-md rounded-sm shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant font-medium">
              Nhóm thể loại
            </span>
            <div className="flex items-baseline gap-2">
              <span className="font-headline-xl text-headline-xl text-on-surface font-bold">
                {summary?.totalCategories ?? '—'}
              </span>
              <span className="font-label-sm text-label-sm text-secondary font-semibold bg-secondary-container/40 px-1.5 py-0.5 rounded-sm">
                {summary?.activeCategories ?? 0} đang dùng
              </span>
            </div>
            <span className="font-body-sm text-body-sm text-outline block">
              Khung phân loại DDC 23
            </span>
          </div>
          <div className="w-11 h-11 rounded-sm bg-surface-container-low flex items-center justify-center text-primary">
            <span className="material-symbols-outlined text-[24px]">category</span>
          </div>
        </div>

        <div className="bg-surface-container-lowest p-space-md rounded-sm shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant font-medium">
              Đầu sách phân loại
            </span>
            <div className="flex items-baseline gap-2">
              <span className="font-headline-xl text-headline-xl text-on-surface font-bold">
                {(summary?.classifiedBooks ?? 0).toLocaleString('vi-VN')}
              </span>
              <span className="font-label-sm text-label-sm text-secondary font-semibold bg-secondary-container/40 px-1.5 py-0.5 rounded-sm">
                {classifiedPct}%
              </span>
            </div>
            <span className="font-body-sm text-body-sm text-outline block">
              Tổng số {(summary?.totalCopies ?? 0).toLocaleString('vi-VN')} bản sao
            </span>
          </div>
          <div className="w-11 h-11 rounded-sm bg-surface-container-low flex items-center justify-center text-secondary">
            <span className="material-symbols-outlined text-[24px]">auto_stories</span>
          </div>
        </div>

        <div className="bg-surface-container-lowest p-space-md rounded-sm shadow-sm flex items-center justify-between">
          <div className="space-y-1 min-w-0">
            <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant font-medium">
              Thể loại nhiều sách nhất
            </span>
            <div className="font-headline-sm text-headline-sm text-on-surface font-bold truncate max-w-[200px]">
              {summary?.topCategory?.name || 'Chưa có dữ liệu'}
            </div>
            <div className="flex items-center gap-1.5">
              {summary?.topCategory?.ddcCode && (
                <span className="font-code-md text-code-md font-semibold text-primary bg-primary-fixed/40 px-1.5 py-0.2 rounded-sm">
                  DDC {summary.topCategory.ddcCode}
                </span>
              )}
              <span className="font-label-sm text-label-sm text-outline">
                {summary?.topCategory ? `${summary.topCategory.bookCount} đầu sách` : '—'}
              </span>
            </div>
          </div>
          <div className="w-11 h-11 rounded-sm bg-surface-container-low flex items-center justify-center text-primary-container shrink-0">
            <span className="material-symbols-outlined text-[24px]">trending_up</span>
          </div>
        </div>

        <div className="bg-surface-container-lowest p-space-md rounded-sm shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant font-medium">
              Vị trí kệ phân bổ
            </span>
            <div className="flex items-baseline gap-2">
              <span className="font-headline-xl text-headline-xl text-on-surface font-bold">
                {summary?.totalShelves ?? shelves.length}
              </span>
              <button
                type="button"
                onClick={onOpenShelves}
                className="font-label-sm text-label-sm text-tertiary font-semibold bg-tertiary-fixed/60 px-1.5 py-0.5 rounded-sm hover:underline"
              >
                Chỉnh sửa kệ
              </button>
            </div>
            <span className="font-body-sm text-body-sm text-outline block">
              Quản lý khu vực & tầng lưu trữ
            </span>
          </div>
          <div className="w-11 h-11 rounded-sm bg-surface-container-low flex items-center justify-center text-tertiary">
            <span className="material-symbols-outlined text-[24px]">shelves</span>
          </div>
        </div>
      </div>

      <div className="bg-surface-container-lowest p-space-sm rounded-sm shadow-sm flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-2">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-72">
            <span className="material-symbols-outlined absolute left-2.5 top-1/2 -translate-y-1/2 text-outline text-[18px]">search</span>
            <input
              className="w-full h-9 pl-9 pr-3 bg-surface-container-low text-on-surface placeholder-outline font-body-sm text-body-sm rounded-sm focus:outline-none focus:bg-surface-container-lowest shadow-inner"
              placeholder="Tìm theo tên thể loại, mã CAT hoặc DDC..."
              type="search"
              value={filters.q}
              onChange={(e) => updateFilter('q', e.target.value)}
            />
          </div>
          <select
            className="h-9 px-3 bg-surface-container-low text-on-surface font-label-md text-label-md rounded-sm focus:outline-none cursor-pointer"
            value={filters.ddcGroup}
            onChange={(e) => updateFilter('ddcGroup', e.target.value)}
          >
            <option value="">Tất cả đại lớp DDC</option>
            {DDC_CLASSES.map(([code, label]) => (
              <option key={code} value={code}>{label}</option>
            ))}
          </select>
          <select
            className="h-9 px-3 bg-surface-container-low text-on-surface font-label-md text-label-md rounded-sm focus:outline-none cursor-pointer"
            value={filters.shelf}
            onChange={(e) => updateFilter('shelf', e.target.value)}
          >
            <option value="">Tất cả vị trí kệ</option>
            {shelves.map((s) => (
              <option key={s.documentId} value={s.documentId}>
                {s.code}{s.zone ? ` — ${s.zone}` : ''}{s.floor ? ` (${s.floor})` : ''}
              </option>
            ))}
          </select>
          <select
            className="h-9 px-3 bg-surface-container-low text-on-surface font-label-md text-label-md rounded-sm focus:outline-none cursor-pointer"
            value={filters.status}
            onChange={(e) => updateFilter('status', e.target.value)}
          >
            <option value="">Tất cả trạng thái</option>
            <option value="active">Đang lưu hành</option>
            <option value="inactive">Ngừng sử dụng</option>
          </select>
        </div>

        <div className="flex items-center gap-2 justify-end">
          <button
            className="h-9 px-2.5 bg-surface-container-low text-on-surface-variant hover:text-on-surface hover:bg-surface-container font-label-md text-label-md rounded-sm flex items-center gap-1 transition-colors"
            type="button"
            onClick={resetFilters}
          >
            <span className="material-symbols-outlined text-[16px]">restart_alt</span>
            <span>Đặt lại</span>
          </button>
          <span className="text-outline-variant font-code-md">|</span>
          <div className="font-label-sm text-label-sm text-outline px-1">
            Hiển thị <span className="font-bold text-on-surface">{rows.length}</span> thể loại
          </div>
        </div>
      </div>

      {error && (
        <div role="alert" className="p-3 bg-error-container text-on-error-container rounded-sm flex items-center justify-between">
          <span>{error}</span>
          <button type="button" onClick={onReload} className="underline font-semibold">Thử lại</button>
        </div>
      )}

      <div className="bg-surface-container-lowest rounded-none shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-surface-container-low text-on-surface-variant font-label-sm text-label-sm uppercase tracking-wider h-11 select-none">
                <th className="px-4 font-semibold w-28">Mã thể loại</th>
                <th className="px-3 font-semibold w-32">Khung Dewey</th>
                <th className="px-4 font-semibold min-w-[220px]">Tên phân nhóm thể loại</th>
                <th className="px-3 font-semibold min-w-[180px]">Vị trí lưu kho</th>
                <th className="px-3 font-semibold text-right w-28">Số đầu sách</th>
                <th className="px-3 font-semibold text-right w-28">Tổng bản sao</th>
                <th className="px-3 font-semibold w-32 text-center">Trạng thái</th>
                <th className="px-4 font-semibold w-32 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-container font-body-md text-body-md text-on-surface">
              {loading && (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-on-surface-variant">
                    Đang tải danh sách thể loại…
                  </td>
                </tr>
              )}
              {!loading && pagedRows.length === 0 && (
                <tr>
                  <td colSpan={8} className="p-8 text-center text-on-surface-variant">
                    Không tìm thấy thể loại phù hợp.
                  </td>
                </tr>
              )}
              {!loading && pagedRows.map((cat) => (
                <tr key={cat.documentId} className="hover:bg-surface-container-low/70 transition-colors h-12">
                  <td className="px-4 font-code-md text-code-md font-semibold text-on-surface">
                    {cat.code}
                  </td>
                  <td className="px-3">
                    <span className="inline-flex items-center px-2 py-0.5 rounded-sm bg-surface-container text-primary font-code-md text-code-md font-bold">
                      {cat.ddcCode}
                    </span>
                  </td>
                  <td className="px-4 py-2">
                    <div className="font-semibold text-on-surface leading-tight">{cat.name}</div>
                    {(cat.ddcClass || cat.note) && (
                      <div className="font-body-sm text-body-sm text-outline mt-0.5 line-clamp-1">
                        {cat.ddcClass || cat.note}
                      </div>
                    )}
                  </td>
                  <td className="px-3">
                    {cat.shelf ? (
                      <div className="flex items-center gap-1.5 font-label-md text-label-md">
                        <span className="material-symbols-outlined text-[16px] text-primary">location_on</span>
                        <span>
                          {cat.shelf.code}
                          {cat.shelf.zone ? ` — ${cat.shelf.zone}` : ''}
                          {cat.shelf.floor ? ` (${cat.shelf.floor})` : ''}
                        </span>
                      </div>
                    ) : (
                      <span className="text-outline text-sm">Chưa gán kệ</span>
                    )}
                  </td>
                  <td className="px-3 text-right font-code-md font-semibold">
                    {cat.bookCount.toLocaleString('vi-VN')}
                  </td>
                  <td className="px-3 text-right font-code-md text-on-surface-variant">
                    {cat.copyCount.toLocaleString('vi-VN')}
                  </td>
                  <td className="px-3 text-center">
                    <span
                      className={`inline-block px-2 py-0.5 rounded-sm font-label-sm text-label-sm font-semibold ${
                        cat.status === 'active'
                          ? 'bg-secondary-container/40 text-on-secondary-container'
                          : 'bg-surface-container text-on-surface-variant'
                      }`}
                    >
                      {cat.status === 'active' ? 'Đang lưu hành' : 'Ngừng sử dụng'}
                    </span>
                  </td>
                  <td className="px-4 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        className="w-7 h-7 flex items-center justify-center text-on-surface-variant hover:text-primary hover:bg-surface-container rounded-sm transition-colors"
                        title="Xem sách thuộc thể loại"
                        type="button"
                        onClick={() => onViewBooks(cat)}
                      >
                        <span className="material-symbols-outlined text-[18px]">menu_book</span>
                      </button>
                      <button
                        className="w-7 h-7 flex items-center justify-center text-on-surface-variant hover:text-primary hover:bg-surface-container rounded-sm transition-colors"
                        title="Chỉnh sửa"
                        type="button"
                        onClick={() => onEdit(cat)}
                      >
                        <span className="material-symbols-outlined text-[18px]">edit</span>
                      </button>
                      <button
                        className="w-7 h-7 flex items-center justify-center text-on-surface-variant hover:text-error hover:bg-surface-container rounded-sm transition-colors"
                        title="Xóa thể loại"
                        type="button"
                        onClick={() => onDelete(cat)}
                      >
                        <span className="material-symbols-outlined text-[18px]">delete</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="p-space-sm bg-surface-container-lowest flex flex-col sm:flex-row items-center justify-between gap-3 text-on-surface-variant">
          <div className="flex items-center gap-2 font-body-sm text-body-sm">
            <span>Hiển thị</span>
            <select
              className="h-8 px-2 bg-surface-container-low rounded-sm text-on-surface font-label-md text-label-md focus:outline-none cursor-pointer"
              value={pageSize}
              onChange={(e) => {
                setPageSize(Number(e.target.value));
                setPage(1);
              }}
            >
              <option value={10}>10 mục / trang</option>
              <option value={25}>25 mục / trang</option>
              <option value={50}>50 mục / trang</option>
            </select>
            <span className="hidden sm:inline">
              | Trang {currentPage} / {pageCount} (Tổng {rows.length} thể loại)
            </span>
          </div>
          <div className="flex items-center gap-1 font-label-md text-label-md">
            <button
              className="h-8 px-3 rounded-sm bg-surface-container-low text-on-surface hover:bg-surface-container disabled:opacity-50"
              disabled={currentPage <= 1}
              type="button"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Trước
            </button>
            <span className="px-3 font-semibold text-primary">{currentPage}</span>
            <button
              className="h-8 px-3 rounded-sm bg-surface-container-low text-on-surface hover:bg-surface-container disabled:opacity-50"
              disabled={currentPage >= pageCount}
              type="button"
              onClick={() => setPage((p) => Math.min(pageCount, p + 1))}
            >
              Sau
            </button>
          </div>
        </div>
      </div>

      <div className="bg-surface-container-lowest p-space-md rounded-sm shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-space-md">
        <div className="flex items-center gap-space-md">
          <div className="w-12 h-12 rounded-sm bg-primary-fixed flex items-center justify-center text-primary flex-shrink-0">
            <span className="material-symbols-outlined text-[28px]">format_list_numbered</span>
          </div>
          <div>
            <h2 className="font-headline-sm text-headline-sm font-bold text-on-surface">
              Khung 10 Đại lớp Phân loại Thập phân Dewey (DDC 23)
            </h2>
            <p className="font-body-sm text-body-sm text-on-surface-variant mt-0.5">
              000 Tin học & Tổng quát • 100 Triết học & Tâm lý • 200 Tôn giáo • 300 KHXH • 400 Ngôn ngữ • 500 KHTN • 600 Kỹ thuật • 700 Nghệ thuật • 800 Văn học • 900 Lịch sử
            </p>
          </div>
        </div>
        <button
          className="h-9 px-3 bg-surface-container-low hover:bg-surface-container text-primary font-label-md text-label-md rounded-sm flex items-center gap-1.5 flex-shrink-0 transition-colors"
          type="button"
          onClick={onOpenDdcGuide}
        >
          <span className="material-symbols-outlined text-[18px]">help_outline</span>
          <span>Xem quy chuẩn biên mục Dewey</span>
        </button>
      </div>
    </div>
  );
}

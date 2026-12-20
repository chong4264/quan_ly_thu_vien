import { Link } from 'react-router-dom';

const num = (v) => new Intl.NumberFormat('vi-VN').format(Number(v || 0));

export default function Section2({ kpi = {}, loading }) {
  const placeholder = loading ? '—' : null;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-space-md">
      <Link to="/quan-ly-dau-sach" className="bg-surface-container-lowest p-4 rounded-sm shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between text-on-surface-variant mb-2">
          <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline font-semibold">Tổng đầu sách</span>
          <div className="w-7 h-7 rounded-sm bg-primary-fixed flex items-center justify-center text-primary">
            <span className="material-symbols-outlined text-[18px]">auto_stories</span>
          </div>
        </div>
        <div>
          <div className="font-headline-lg text-headline-lg font-bold text-on-surface">{placeholder ?? num(kpi.totalBooks)}</div>
          <div className="flex items-center gap-1 mt-1 font-body-sm text-body-sm text-secondary">
            <span className="material-symbols-outlined text-[14px]">trending_up</span>
            <span className="font-semibold">+{num(kpi.newBooksThisMonth)}</span>
            <span className="text-on-surface-variant font-normal">tháng này</span>
          </div>
        </div>
      </Link>

      <Link to="/quan-ly-ban-sao" className="bg-surface-container-lowest p-4 rounded-sm shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between text-on-surface-variant mb-2">
          <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline font-semibold">Tổng bản sao</span>
          <div className="w-7 h-7 rounded-sm bg-surface-container-high flex items-center justify-center text-primary">
            <span className="material-symbols-outlined text-[18px]">collections_bookmark</span>
          </div>
        </div>
        <div>
          <div className="font-headline-lg text-headline-lg font-bold text-on-surface">{placeholder ?? num(kpi.totalCopies)}</div>
          <div className="mt-1 font-body-sm text-body-sm text-on-surface-variant flex items-center justify-between">
            <span>Có sẵn:</span>
            <span className="font-code-md text-code-md font-bold text-secondary">{placeholder ?? num(kpi.availableCopies)}</span>
          </div>
        </div>
      </Link>

      <Link to="/quan-ly-doc-gia" className="bg-surface-container-lowest p-4 rounded-sm shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between text-on-surface-variant mb-2">
          <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline font-semibold">Độc giả tích cực</span>
          <div className="w-7 h-7 rounded-sm bg-secondary-fixed flex items-center justify-center text-secondary">
            <span className="material-symbols-outlined text-[18px]">group</span>
          </div>
        </div>
        <div>
          <div className="font-headline-lg text-headline-lg font-bold text-on-surface">{placeholder ?? num(kpi.activePatrons)}</div>
          <div className="mt-1 font-body-sm text-body-sm text-on-surface-variant truncate">
            Tổng hồ sơ: <span className="font-semibold text-on-surface">{placeholder ?? num(kpi.totalPatrons)}</span>
          </div>
        </div>
      </Link>

      <Link to="/phieu-muon-tra" className="bg-surface-container-lowest p-4 rounded-sm shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between text-on-surface-variant mb-2">
          <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline font-semibold">Đang được mượn</span>
          <div className="w-7 h-7 rounded-sm bg-primary-fixed-dim flex items-center justify-center text-primary">
            <span className="material-symbols-outlined text-[18px]">outbox</span>
          </div>
        </div>
        <div>
          <div className="font-headline-lg text-headline-lg font-bold text-primary">
            {placeholder ?? num(kpi.borrowingItems)}{' '}
            <span className="font-label-md text-label-md font-normal text-on-surface-variant">cuốn</span>
          </div>
          <div className="mt-1 font-body-sm text-body-sm text-on-surface-variant">
            Tỷ lệ lưu thông: <span className="font-semibold text-on-surface">{kpi.circulationRate ?? 0}%</span>
          </div>
        </div>
      </Link>

      <Link to="/phieu-muon-tra" className="bg-surface-container-lowest p-4 rounded-sm shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between text-on-surface-variant mb-2">
          <span className="font-label-sm text-label-sm uppercase tracking-wider text-error font-semibold">Sách quá hạn</span>
          <div className="w-7 h-7 rounded-sm bg-error-container flex items-center justify-center text-error">
            <span className="material-symbols-outlined text-[18px]">warning</span>
          </div>
        </div>
        <div>
          <div className="font-headline-lg text-headline-lg font-bold text-error">
            {placeholder ?? num(kpi.overdueItems)}{' '}
            <span className="font-label-md text-label-md font-normal text-on-surface-variant">cuốn</span>
          </div>
          <div className="mt-1 font-label-sm text-label-sm text-error flex items-center gap-1 font-semibold">
            <span className="material-symbols-outlined text-[14px]">priority_high</span>
            {loading ? 'Đang kiểm tra...' : (kpi.overdueItems ?? 0) > 0 ? 'Cần gửi nhắc nhở' : 'Không có sách quá hạn'}
          </div>
        </div>
      </Link>

      <div className="bg-surface-container-lowest p-4 rounded-sm shadow-sm flex flex-col justify-between hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between text-on-surface-variant mb-2">
          <span className="font-label-sm text-label-sm uppercase tracking-wider text-outline font-semibold">Phạt đã thu</span>
          <div className="w-7 h-7 rounded-sm bg-tertiary-fixed flex items-center justify-center text-tertiary">
            <span className="material-symbols-outlined text-[18px]">payments</span>
          </div>
        </div>
        <div>
          <div className="font-headline-md text-headline-md font-bold text-on-surface leading-tight">
            {placeholder ?? num(kpi.collectedFine)}{' '}
            <span className="font-label-sm text-label-sm font-normal text-on-surface-variant">đ</span>
          </div>
          <div className="mt-1 font-body-sm text-body-sm text-on-surface-variant truncate">
            Chưa thu: <span className="font-semibold text-on-surface">{placeholder ?? num(kpi.unpaidFine)} đ</span>
          </div>
        </div>
      </div>
    </div>
  );
}

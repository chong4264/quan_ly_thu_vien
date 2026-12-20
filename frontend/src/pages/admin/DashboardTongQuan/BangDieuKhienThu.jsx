import { Link } from 'react-router-dom';
import { useToast } from '../../../context/ToastContext';
import { fmtDate } from '../../../lib/format';

function getCurrentTerm() {
  const now = new Date();
  const m = now.getMonth() + 1;
  const y = now.getFullYear();
  if (m >= 9) return `HỌC KỲ I · ${y}-${y + 1}`;
  if (m === 1) return `HỌC KỲ I · ${y - 1}-${y}`;
  if (m <= 6) return `HỌC KỲ II · ${y - 1}-${y}`;
  return `HỌC KỲ HÈ · ${y - 1}-${y}`;
}

function csvCell(value) {
  const s = String(value ?? '').replace(/"/g, '""');
  return `"${s}"`;
}

export default function BangDieuKhienThu({ data, refreshing, onRefresh }) {
  const toast = useToast();

  function exportReport() {
    if (!data) {
      toast('Chưa có dữ liệu để xuất báo cáo');
      return;
    }
    const kpi = data.kpi || {};
    const lines = [
      ['BÁO CÁO TỔNG QUAN THƯ VIỆN', `Ngày xuất: ${fmtDate(new Date())}`],
      [],
      ['CHỈ SỐ TỔNG QUAN', 'GIÁ TRỊ'],
      ['Tổng đầu sách', kpi.totalBooks ?? 0],
      ['Đầu sách mới trong tháng', kpi.newBooksThisMonth ?? 0],
      ['Tổng bản sao', kpi.totalCopies ?? 0],
      ['Bản sao có sẵn', kpi.availableCopies ?? 0],
      ['Độc giả tích cực', kpi.activePatrons ?? 0],
      ['Tổng độc giả', kpi.totalPatrons ?? 0],
      ['Đang được mượn (cuốn)', kpi.borrowingItems ?? 0],
      ['Tỷ lệ lưu thông (%)', kpi.circulationRate ?? 0],
      ['Sách quá hạn (cuốn)', kpi.overdueItems ?? 0],
      ['Phạt đã thu (VNĐ)', kpi.collectedFine ?? 0],
      ['Phạt chưa thu ước tính (VNĐ)', kpi.unpaidFine ?? 0],
      [],
      ['XU HƯỚNG 6 THÁNG', 'Lượt mượn', 'Lượt trả', 'Quá hạn'],
      ...(data.monthlyTrend?.months || []).map((m) => [m.label, m.loans, m.returns, m.overdue]),
      [],
      ['TOP THỂ LOẠI', 'Lượt mượn'],
      ...(data.topCategories?.items || []).map((c) => [c.name, c.count]),
      [],
      ['DANH SÁCH QUÁ HẠN', 'Mã SV', 'Lớp', 'Tên sách', 'Hạn trả', 'Số ngày trễ', 'Phạt tạm tính'],
      ...(data.urgentOverdue?.items || []).map((i) => [
        i.patronName,
        i.studentCode,
        i.className,
        i.bookTitle,
        i.dueDate,
        i.lateDays,
        i.estimatedFine,
      ]),
    ];

    const csv = '\uFEFF' + lines.map((row) => row.map(csvCell).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bao-cao-dashboard-${data.today || 'thu-vien'}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast('Đã xuất báo cáo tổng quan CSV');
  }

  return (
    <div className="flex flex-col md:flex-row md:items-end justify-between gap-space-md">
      <div>
        <nav className="flex items-center gap-space-xs text-on-surface-variant font-label-sm text-label-sm mb-1">
          <Link to="/dashboard-tong-quan" className="hover:text-primary transition-colors flex items-center gap-1">
            <span className="material-symbols-outlined text-[15px]">home</span>
            Trang chủ
          </Link>
          <span>/</span>
          <span className="text-on-surface font-semibold">Tổng quan quản trị thư viện</span>
        </nav>
        <div className="flex flex-wrap items-center gap-space-sm">
          <h1 className="font-headline-xl text-headline-xl text-on-surface tracking-tight">Bảng điều khiển Thư viện</h1>
          <span className="bg-secondary-fixed text-on-secondary-fixed font-code-md text-code-md px-2 py-0.5 rounded-sm font-semibold flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-secondary animate-pulse" />
            {getCurrentTerm()}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-space-sm">
        <div className="flex items-center bg-surface-container-lowest px-3 py-1.5 rounded-sm shadow-sm text-on-surface-variant font-body-sm text-body-sm">
          <span className="material-symbols-outlined text-[16px] mr-1.5 text-outline">calendar_today</span>
          Hôm nay: <span className="font-semibold text-on-surface ml-1">{fmtDate(new Date())}</span>
        </div>
        <button
          type="button"
          className="bg-surface-container-lowest hover:bg-surface-container-low text-on-surface px-3 py-1.5 rounded-sm shadow-sm font-label-md text-label-md flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
          disabled={!data}
          onClick={exportReport}
        >
          <span className="material-symbols-outlined text-[16px] text-primary">download</span>
          Xuất báo cáo
        </button>
        <button
          type="button"
          className="bg-primary-container hover:bg-primary text-on-primary px-3.5 py-1.5 rounded-sm shadow-sm font-label-md text-label-md flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
          disabled={refreshing}
          onClick={onRefresh}
        >
          <span className={`material-symbols-outlined text-[16px] ${refreshing ? 'animate-spin' : ''}`}>sync</span>
          {refreshing ? 'Đang đồng bộ...' : 'Đồng bộ dữ liệu'}
        </button>
      </div>
    </div>
  );
}

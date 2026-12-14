export default function Section2({
  selectedCount,
  onClear,
  onPrintBarcodes,
  onMoveShelf,
  onMarkProcessing,
  onMarkAvailable,
  onMarkDamaged,
}) {
  if (!selectedCount) return null;

  return (
    <div className="mx-space-xl mb-space-sm">
      <div className="bg-surface-container-highest px-space-md py-2 rounded-sm shadow flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-space-sm">
          <span className="material-symbols-outlined text-primary text-[20px]">check_box</span>
          <span className="font-label-md text-label-md text-on-surface font-semibold">
            Đã chọn <span className="text-primary">{selectedCount}</span> bản sao
          </span>
          <button
            type="button"
            onClick={onClear}
            className="text-xs text-on-surface-variant hover:underline ml-2"
          >
            Bỏ chọn
          </button>
        </div>
        <div className="flex flex-wrap items-center gap-space-sm">
          <button
            type="button"
            className="px-space-sm py-1 bg-surface-container-lowest text-on-surface hover:bg-surface-container font-label-sm text-label-sm rounded-sm transition-colors flex items-center gap-1 shadow-sm"
            onClick={onPrintBarcodes}
          >
            <span className="material-symbols-outlined text-[16px]">print</span>
            In nhãn mã vạch
          </button>
          <button
            type="button"
            className="px-space-sm py-1 bg-surface-container-lowest text-on-surface hover:bg-surface-container font-label-sm text-label-sm rounded-sm transition-colors flex items-center gap-1 shadow-sm"
            onClick={onMoveShelf}
          >
            <span className="material-symbols-outlined text-[16px]">move_item</span>
            Di chuyển kệ
          </button>
          <button
            type="button"
            className="px-space-sm py-1 bg-surface-container-lowest text-secondary hover:bg-surface-container font-label-sm text-label-sm rounded-sm transition-colors flex items-center gap-1 shadow-sm"
            onClick={onMarkAvailable}
          >
            <span className="material-symbols-outlined text-[16px]">check_circle</span>
            Đưa lên kệ sẵn sàng
          </button>
          <button
            type="button"
            className="px-space-sm py-1 bg-surface-container-lowest text-on-surface hover:bg-surface-container font-label-sm text-label-sm rounded-sm transition-colors flex items-center gap-1 shadow-sm"
            onClick={onMarkProcessing}
          >
            <span className="material-symbols-outlined text-[16px]">build</span>
            Chuyển Đang xử lý
          </button>
          <button
            type="button"
            className="px-space-sm py-1 bg-surface-container-lowest text-error hover:bg-error-container font-label-sm text-label-sm rounded-sm transition-colors flex items-center gap-1 shadow-sm"
            onClick={onMarkDamaged}
          >
            <span className="material-symbols-outlined text-[16px]">report_problem</span>
            Báo hỏng hàng loạt
          </button>
        </div>
      </div>
    </div>
  );
}

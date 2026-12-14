const TABS = [
  ['all', 'apps', 'Tất cả cấu hình'],
  ['quota', 'swap_horiz', 'Định mức mượn trả & Gia hạn'],
  ['fines', 'payments', 'Khung tiền phạt & Bồi thường'],
  ['notifications', 'mark_email_unread', 'Nhắc nợ & Kiểm tra Email'],
];

export default function Section2({ activeTab, onSelectTab }) {
  return (
    <div className="bg-surface-container-lowest rounded-lg shadow-sm p-1.5">
      <div className="flex items-center gap-1 overflow-x-auto no-scrollbar scroll-smooth">
        {TABS.map(([id, icon, label]) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-sm font-label-md text-label-md shrink-0 transition-colors ${
                active
                  ? 'bg-primary-container text-on-primary font-semibold shadow-sm'
                  : 'text-on-surface-variant hover:text-on-surface hover:bg-surface-container font-medium'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">{icon}</span>
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

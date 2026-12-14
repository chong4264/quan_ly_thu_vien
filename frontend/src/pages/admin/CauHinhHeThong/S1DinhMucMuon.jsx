import { useState } from 'react';
import { api } from '../../../lib/api';
import { useToast } from '../../../context/ToastContext';

function AddPatronTypeModal({ onClose, onCreated }) {
  const toast = useToast();
  const [form, setForm] = useState({
    name: '',
    maxBooks: 5,
    loanDays: 14,
    maxRenewals: 2,
    renewDays: 7,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await api('/patron-types/manage', {
        method: 'POST',
        body: {
          data: {
            name: form.name.trim(),
            maxBooks: Number(form.maxBooks),
            loanDays: Number(form.loanDays),
            maxRenewals: Number(form.maxRenewals),
            renewDays: Number(form.renewDays),
          },
        },
      });
      toast('Đã thêm nhóm độc giả mới');
      onCreated();
    } catch (err) {
      setError(err.message || 'Không thêm được nhóm độc giả');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-inverse-surface/40 backdrop-blur-sm p-4">
      <div className="bg-surface-container-lowest w-full max-w-md rounded-sm shadow-xl overflow-hidden">
        <div className="px-space-md py-3 bg-surface-container-low flex items-center justify-between">
          <span className="font-headline-sm font-bold text-on-surface">Thêm nhóm độc giả mới</span>
          <button type="button" onClick={onClose} className="text-on-surface-variant hover:text-error">
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>
        <form onSubmit={submit} className="p-space-md space-y-3">
          <div>
            <label className="block text-sm font-medium mb-1">Tên nhóm độc giả *</label>
            <input
              className="w-full h-9 px-3 bg-surface-container-low rounded-sm border border-outline-variant text-sm"
              placeholder="VD: Sinh viên Nghiên cứu"
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium mb-1">Số sách tối đa</label>
              <input
                type="number"
                min={1}
                max={50}
                className="w-full h-9 px-3 bg-surface-container-low rounded-sm border border-outline-variant text-sm"
                value={form.maxBooks}
                onChange={(e) => setForm((f) => ({ ...f, maxBooks: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Thời hạn mượn (ngày)</label>
              <input
                type="number"
                min={1}
                max={365}
                className="w-full h-9 px-3 bg-surface-container-low rounded-sm border border-outline-variant text-sm"
                value={form.loanDays}
                onChange={(e) => setForm((f) => ({ ...f, loanDays: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Số lần gia hạn</label>
              <input
                type="number"
                min={0}
                max={10}
                className="w-full h-9 px-3 bg-surface-container-low rounded-sm border border-outline-variant text-sm"
                value={form.maxRenewals}
                onChange={(e) => setForm((f) => ({ ...f, maxRenewals: e.target.value }))}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Ngày cộng thêm/lần</label>
              <input
                type="number"
                min={1}
                max={90}
                className="w-full h-9 px-3 bg-surface-container-low rounded-sm border border-outline-variant text-sm"
                value={form.renewDays}
                onChange={(e) => setForm((f) => ({ ...f, renewDays: e.target.value }))}
                required
              />
            </div>
          </div>
          {error && <p className="text-sm text-error bg-error-container/60 p-2 rounded-sm">{error}</p>}
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="h-9 px-4 bg-surface-container-low rounded-sm text-sm">
              Hủy
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-9 px-5 bg-primary text-on-primary rounded-sm text-sm font-semibold disabled:opacity-50"
            >
              {saving ? 'Đang lưu...' : 'Thêm nhóm'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function S1DinhMucMuon({
  activeTab,
  settings,
  setSettings,
  patronTypes,
  setPatronTypes,
  onReload,
}) {
  const toast = useToast();
  const [showAddModal, setShowAddModal] = useState(false);
  const [testEmail, setTestEmail] = useState('');
  const [sendingTest, setSendingTest] = useState(false);

  const showQuota = activeTab === 'all' || activeTab === 'quota';
  const showFines = activeTab === 'all' || activeTab === 'fines';
  const showNotif = activeTab === 'all' || activeTab === 'notifications';

  const updatePatronType = (documentId, field, value) => {
    setPatronTypes((prev) =>
      prev.map((pt) => (pt.documentId === documentId ? { ...pt, [field]: value } : pt))
    );
  };

  const updateSetting = (field, value) => {
    setSettings((prev) => ({ ...prev, [field]: value }));
  };

  const deletePatronType = async (pt) => {
    if (!window.confirm(`Xóa nhóm độc giả "${pt.name}"?`)) return;
    try {
      await api(`/patron-types/manage/${encodeURIComponent(pt.documentId)}`, { method: 'DELETE' });
      toast('Đã xóa nhóm độc giả');
      onReload();
    } catch (e) {
      toast(e.message || 'Không xóa được nhóm độc giả');
    }
  };

  const sendTestEmail = async () => {
    setSendingTest(true);
    try {
      const res = await api('/library-settings/test-email', {
        method: 'POST',
        body: { email: testEmail.trim() || undefined },
      });
      toast(`Đã gửi email kiểm tra tới ${res.to}`);
    } catch (e) {
      toast(e.message || 'Gửi email kiểm tra thất bại (kiểm tra cấu hình SMTP Strapi)');
    } finally {
      setSendingTest(false);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-space-lg">
      {showQuota && (
        <section className={`${activeTab === 'quota' ? 'xl:col-span-12' : 'xl:col-span-8'} bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden flex flex-col justify-between`}>
          <div>
            <div className="p-space-lg bg-surface-container-low flex items-center justify-between">
              <div className="flex items-center gap-space-sm">
                <div className="w-10 h-10 rounded-sm bg-primary-container text-on-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[22px]">group</span>
                </div>
                <div>
                  <h2 className="font-headline-sm text-headline-sm font-bold text-on-surface">
                    1. Định mức mượn tài liệu theo phân nhóm độc giả
                  </h2>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    Áp dụng trực tiếp khi kiểm tra hạn mức mượn và gia hạn sách tại quầy / cổng sinh viên
                  </p>
                </div>
              </div>
              <span className="font-label-sm text-label-sm uppercase bg-surface-container text-primary font-bold px-2 py-1 rounded-sm">
                {patronTypes.length} Nhóm hiệu lực
              </span>
            </div>

            <div className="overflow-x-auto p-space-md">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-surface-container-low font-label-sm text-label-sm uppercase tracking-wider text-on-surface-variant">
                    <th className="py-3 px-4 rounded-l-sm">Đối tượng độc giả</th>
                    <th className="py-3 px-4">Số sách tối đa</th>
                    <th className="py-3 px-4">Thời hạn mượn</th>
                    <th className="py-3 px-4">Số lần gia hạn</th>
                    <th className="py-3 px-4">Cộng thêm/lần</th>
                    <th className="py-3 px-4 rounded-r-sm text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-surface-container font-body-md text-body-md text-on-surface">
                  {patronTypes.map((pt) => (
                    <tr key={pt.documentId} className="hover:bg-surface-container-low/60 transition-colors">
                      <td className="py-3.5 px-4">
                        <input
                          className="w-full min-w-[180px] h-8 px-2 bg-surface-container-low rounded-sm font-semibold text-on-surface focus:bg-surface-container-lowest focus:ring-1 focus:ring-primary"
                          type="text"
                          value={pt.name}
                          onChange={(e) => updatePatronType(pt.documentId, 'name', e.target.value)}
                        />
                        <span className="font-body-sm text-xs text-on-surface-variant block mt-1">
                          {pt.patronCount} độc giả đang thuộc nhóm
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5">
                          <input
                            className="w-16 h-8 px-2 bg-surface-container-lowest border border-outline-variant rounded-sm font-code-md text-center"
                            type="number"
                            min={1}
                            max={50}
                            value={pt.maxBooks}
                            onChange={(e) => updatePatronType(pt.documentId, 'maxBooks', Number(e.target.value))}
                          />
                          <span className="text-on-surface-variant font-label-sm text-label-sm">cuốn</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5">
                          <input
                            className="w-16 h-8 px-2 bg-surface-container-lowest border border-outline-variant rounded-sm font-code-md text-center"
                            type="number"
                            min={1}
                            max={365}
                            value={pt.loanDays}
                            onChange={(e) => updatePatronType(pt.documentId, 'loanDays', Number(e.target.value))}
                          />
                          <span className="text-on-surface-variant font-label-sm text-label-sm">ngày</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5">
                          <input
                            className="w-16 h-8 px-2 bg-surface-container-lowest border border-outline-variant rounded-sm font-code-md text-center"
                            type="number"
                            min={0}
                            max={10}
                            value={pt.maxRenewals}
                            onChange={(e) => updatePatronType(pt.documentId, 'maxRenewals', Number(e.target.value))}
                          />
                          <span className="text-on-surface-variant font-label-sm text-label-sm">lần</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-1.5">
                          <input
                            className="w-16 h-8 px-2 bg-surface-container-lowest border border-outline-variant rounded-sm font-code-md text-center"
                            type="number"
                            min={1}
                            max={90}
                            value={pt.renewDays}
                            onChange={(e) => updatePatronType(pt.documentId, 'renewDays', Number(e.target.value))}
                          />
                          <span className="text-on-surface-variant font-label-sm text-label-sm">ngày</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => deletePatronType(pt)}
                          disabled={pt.patronCount > 0}
                          title={pt.patronCount > 0 ? 'Không thể xóa nhóm đang có độc giả' : 'Xóa nhóm độc giả'}
                          className="text-error hover:underline text-sm disabled:opacity-40 disabled:cursor-not-allowed"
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

          <div className="p-space-md bg-surface-container-low flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
            <span className="font-body-sm text-body-sm text-on-surface-variant flex items-center gap-1">
              <span className="material-symbols-outlined text-[16px] text-primary">info</span>
              Chỉnh sửa trực tiếp các ô định mức rồi bấm “Lưu thay đổi” để áp dụng.
            </span>
            <button
              className="text-primary hover:text-on-primary-fixed-variant font-label-sm text-label-sm font-semibold flex items-center gap-1"
              type="button"
              onClick={() => setShowAddModal(true)}
            >
              <span className="material-symbols-outlined text-[16px]">add</span>
              Thêm nhóm độc giả mới
            </button>
          </div>
        </section>
      )}

      {showFines && (
        <section className={`${activeTab === 'fines' ? 'xl:col-span-12' : 'xl:col-span-4'} bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden flex flex-col justify-between`}>
          <div>
            <div className="p-space-lg bg-surface-container-low flex items-center gap-space-sm">
              <div className="w-10 h-10 rounded-sm bg-error-container text-on-error-container flex items-center justify-center">
                <span className="material-symbols-outlined text-[22px]">gavel</span>
              </div>
              <div>
                <h2 className="font-headline-sm text-headline-sm font-bold text-on-surface">
                  2. Quy định tiền phạt & Chế tài
                </h2>
                <p className="font-body-sm text-body-sm text-on-surface-variant">
                  Xử phạt quá hạn & bồi hoàn sách hỏng/mất
                </p>
              </div>
            </div>

            <div className="p-space-lg space-y-space-md">
              <div className="space-y-1">
                <label className="font-label-md text-label-md font-semibold text-on-surface flex justify-between">
                  <span>Mức phạt quá hạn</span>
                  <span className="font-label-sm text-label-sm text-error">Áp dụng tức thì</span>
                </label>
                <div className="relative flex items-center">
                  <input
                    className="w-full h-10 px-3 pr-28 bg-surface-container-low rounded-sm font-code-md text-code-md text-on-surface focus:bg-surface-container-lowest shadow-sm"
                    type="number"
                    min={0}
                    step={500}
                    value={settings.finePerDay}
                    onChange={(e) => updateSetting('finePerDay', Number(e.target.value))}
                  />
                  <span className="absolute right-3 font-label-sm text-label-sm text-on-surface-variant pointer-events-none">
                    VNĐ / ngày
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-label-md text-label-md font-semibold text-on-surface">
                  Bồi thường làm trầy / rách bìa nhẹ
                </label>
                <div className="relative flex items-center">
                  <input
                    className="w-full h-10 px-3 pr-16 bg-surface-container-low rounded-sm font-code-md text-code-md text-on-surface focus:bg-surface-container-lowest shadow-sm"
                    type="number"
                    min={0}
                    step={1000}
                    value={settings.scratchedCompensationAmount}
                    onChange={(e) => updateSetting('scratchedCompensationAmount', Number(e.target.value))}
                  />
                  <span className="absolute right-3 font-label-sm text-label-sm text-on-surface-variant pointer-events-none">
                    VNĐ
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-label-md text-label-md font-semibold text-on-surface">
                  Bồi thường hư hỏng nặng (rách trang / ướt)
                </label>
                <div className="relative flex items-center">
                  <input
                    className="w-full h-10 px-3 pr-16 bg-surface-container-low rounded-sm font-code-md text-code-md text-on-surface focus:bg-surface-container-lowest shadow-sm"
                    type="number"
                    min={0}
                    step={1000}
                    value={settings.damagedCompensationAmount}
                    onChange={(e) => updateSetting('damagedCompensationAmount', Number(e.target.value))}
                  />
                  <span className="absolute right-3 font-label-sm text-label-sm text-on-surface-variant pointer-events-none">
                    VNĐ
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-label-md text-label-md font-semibold text-on-surface">
                  Tỷ lệ bồi thường khi mất sách
                </label>
                <div className="relative flex items-center">
                  <input
                    className="w-full h-10 px-3 pr-24 bg-surface-container-low rounded-sm font-code-md text-code-md text-on-surface focus:bg-surface-container-lowest shadow-sm"
                    type="number"
                    min={0}
                    max={500}
                    value={settings.lostCompensationRate}
                    onChange={(e) => updateSetting('lostCompensationRate', Number(e.target.value))}
                  />
                  <span className="absolute right-3 font-label-sm text-label-sm text-on-surface-variant pointer-events-none">
                    % giá bìa
                  </span>
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-label-md text-label-md font-semibold text-on-surface">
                  Số ngày trễ hạn tự động khóa thẻ
                </label>
                <div className="relative flex items-center">
                  <input
                    className="w-full h-10 px-3 pr-16 bg-surface-container-low rounded-sm font-code-md text-code-md text-on-surface focus:bg-surface-container-lowest shadow-sm"
                    type="number"
                    min={1}
                    max={365}
                    value={settings.autoLockAfterDays}
                    onChange={(e) => updateSetting('autoLockAfterDays', Number(e.target.value))}
                  />
                  <span className="absolute right-3 font-label-sm text-label-sm text-on-surface-variant pointer-events-none">
                    ngày
                  </span>
                </div>
              </div>
            </div>
          </div>
          <div className="px-space-lg py-2.5 bg-surface-container-low text-on-surface-variant font-label-sm text-label-sm flex items-center gap-1.5">
            <span className="material-symbols-outlined text-[16px] text-primary">calculate</span>
            <span>Các mức bồi thường dùng chung cho tính phí tại Quầy trả sách.</span>
          </div>
        </section>
      )}

      {showNotif && (
        <section className="xl:col-span-12 bg-surface-container-lowest rounded-xl shadow-sm overflow-hidden flex flex-col justify-between">
          <div>
            <div className="p-space-lg bg-surface-container-low flex items-center justify-between">
              <div className="flex items-center gap-space-sm">
                <div className="w-10 h-10 rounded-sm bg-primary/10 text-primary flex items-center justify-center">
                  <span className="material-symbols-outlined text-[22px]">forward_to_inbox</span>
                </div>
                <div>
                  <h2 className="font-headline-sm text-headline-sm font-bold text-on-surface">
                    3. Thông báo sắp đến hạn & Nhắc nợ quá hạn
                  </h2>
                  <p className="font-body-sm text-body-sm text-on-surface-variant">
                    Cấu hình mốc thời gian nhắc hạn trả sách và kiểm tra kết nối gửi email
                  </p>
                </div>
              </div>
            </div>

            <div className="p-space-lg grid grid-cols-1 md:grid-cols-3 gap-space-md items-end">
              <div className="space-y-1">
                <label className="font-label-md text-label-md font-semibold text-on-surface">
                  Cảnh báo sắp đến hạn trước
                </label>
                <select
                  className="w-full h-10 px-3 bg-surface-container-low rounded-sm font-body-md text-body-md text-on-surface shadow-sm"
                  value={settings.remindBeforeDays}
                  onChange={(e) => updateSetting('remindBeforeDays', Number(e.target.value))}
                >
                  <option value={1}>01 ngày trước khi hết hạn</option>
                  <option value={2}>02 ngày trước khi hết hạn</option>
                  <option value={3}>03 ngày trước khi hết hạn</option>
                  <option value={5}>05 ngày trước khi hết hạn</option>
                  <option value={7}>07 ngày trước khi hết hạn</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-label-md text-label-md font-semibold text-on-surface">
                  Tần suất nhắc khi đã quá hạn
                </label>
                <select
                  className="w-full h-10 px-3 bg-surface-container-low rounded-sm font-body-md text-body-md text-on-surface shadow-sm"
                  value={settings.overdueRemindEvery}
                  onChange={(e) => updateSetting('overdueRemindEvery', e.target.value)}
                >
                  <option value="daily">Mỗi ngày 1 lần</option>
                  <option value="every_2_days">Mỗi 2 ngày một lần</option>
                  <option value="every_3_days">Mỗi 3 ngày một lần</option>
                  <option value="weekly">Hàng tuần (7 ngày/lần)</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-label-md text-label-md font-semibold text-on-surface">
                  Kiểm tra gửi Email nhắc nhở
                </label>
                <div className="flex gap-2">
                  <input
                    type="email"
                    className="flex-1 h-10 px-3 bg-surface-container-low rounded-sm text-sm"
                    placeholder="Email nhận thử (mặc định email của bạn)"
                    value={testEmail}
                    onChange={(e) => setTestEmail(e.target.value)}
                  />
                  <button
                    type="button"
                    disabled={sendingTest}
                    onClick={sendTestEmail}
                    className="h-10 px-4 bg-primary text-on-primary rounded-sm text-sm font-semibold hover:bg-primary-container disabled:opacity-50 whitespace-nowrap"
                  >
                    {sendingTest ? 'Đang gửi...' : 'Gửi thử'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>
      )}

      {showAddModal && (
        <AddPatronTypeModal
          onClose={() => setShowAddModal(false)}
          onCreated={() => {
            setShowAddModal(false);
            onReload();
          }}
        />
      )}
    </div>
  );
}

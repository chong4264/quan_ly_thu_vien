import { useCallback, useEffect, useState } from 'react';
import { api } from '../../../lib/api';
import { useToast } from '../../../context/ToastContext';
import CauHinhThamSo from './CauHinhThamSo';
import Section2 from './Section2';
import S1DinhMucMuon from './S1DinhMucMuon';
import Section4 from './Section4';

export default function CauHinhHeThongPage() {
  const toast = useToast();
  const [settings, setSettings] = useState(null);
  const [patronTypes, setPatronTypes] = useState([]);
  const [savedSnapshot, setSavedSnapshot] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const applyResponse = useCallback((res) => {
    const s = res.settings || {};
    const pt = res.patronTypes || [];
    setSettings(s);
    setPatronTypes(pt);
    setSavedSnapshot(JSON.stringify({ settings: s, patronTypes: pt }));
  }, []);

  const loadData = useCallback(() => api('/library-settings/manage')
    .then(applyResponse)
    .catch((e) => { setError(e.message || 'Không tải được cấu hình hệ thống'); })
    .finally(() => { setLoading(false); }), [applyResponse]);

  const reloadData = () => {
    setLoading(true);
    setError('');
    return loadData();
  };

  useEffect(() => {
    loadData();
  }, [loadData]);

  const isDirty = settings && savedSnapshot !== JSON.stringify({ settings, patronTypes });

  const handleSave = useCallback(async () => {
    if (!settings || saving) return;
    setSaving(true);
    try {
      const res = await api('/library-settings/manage', {
        method: 'PUT',
        body: { settings, patronTypes },
      });
      applyResponse(res);
      toast('Đã lưu và áp dụng cấu hình hệ thống');
    } catch (e) {
      toast(e.message || 'Không lưu được cấu hình');
    } finally {
      setSaving(false);
    }
  }, [applyResponse, patronTypes, saving, settings, toast]);

  const handleResetDefaults = async () => {
    if (!window.confirm('Khôi phục các tham số phạt và nhắc nợ về giá trị mặc định?')) return;
    setSaving(true);
    try {
      const res = await api('/library-settings/reset', { method: 'POST' });
      applyResponse(res);
      toast('Đã khôi phục cấu hình mặc định');
    } catch (e) {
      toast(e.message || 'Không khôi phục được cấu hình');
    } finally {
      setSaving(false);
    }
  };

  const handleDiscard = () => {
    if (!savedSnapshot) return;
    const parsed = JSON.parse(savedSnapshot);
    setSettings(parsed.settings);
    setPatronTypes(parsed.patronTypes);
    toast('Đã hoàn tác thay đổi chưa lưu');
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSave();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSave]);

  return (
    <main className="relative pt-16 bg-surface min-h-screen">
      <div className="flex flex-col w-full">
        <div className="w-full max-w-[1520px] mx-auto px-space-md lg:px-space-xl py-space-lg space-y-space-lg">
          <CauHinhThamSo
            updatedAt={settings?.updatedAt}
            saving={saving}
            onResetDefaults={handleResetDefaults}
            onSave={handleSave}
          />
          <Section2 activeTab={activeTab} onSelectTab={setActiveTab} />

          {loading && (
            <div className="bg-surface-container-lowest p-8 rounded-xl text-center text-on-surface-variant">
              Đang tải cấu hình hệ thống…
            </div>
          )}

          {!loading && error && (
            <div role="alert" className="p-4 bg-error-container text-on-error-container rounded-sm flex items-center justify-between">
              <span>{error}</span>
              <button type="button" onClick={reloadData} className="underline font-semibold">Thử lại</button>
            </div>
          )}

          {!loading && !error && settings && (
            <S1DinhMucMuon
              activeTab={activeTab}
              settings={settings}
              setSettings={setSettings}
              patronTypes={patronTypes}
              setPatronTypes={setPatronTypes}
              onReload={reloadData}
            />
          )}

          <Section4
            isDirty={!!isDirty}
            saving={saving}
            onDiscard={handleDiscard}
            onSave={handleSave}
          />
        </div>
      </div>
    </main>
  );
}

import { api, qs } from './api';

export const listPatrons = (query) => api(`/patrons/manage?${qs(query)}`);
export const getPatronStats = () => api('/patrons/manage/stats');
export const getPatron = (id) => api(`/patrons/manage/${encodeURIComponent(id)}`);
export const getPatronHistory = (id) => api(`/patrons/manage/${encodeURIComponent(id)}/history`);
export const patronOptions = (q = '') => api(`/patrons/manage/options?${qs({ q })}`);
export const savePatron = (id, data) =>
  api(id ? `/patrons/manage/${encodeURIComponent(id)}` : '/patrons/manage', {
    method: id ? 'PUT' : 'POST',
    body: { data },
  });
export const deletePatron = (id) =>
  api(`/patrons/manage/${encodeURIComponent(id)}`, { method: 'DELETE' });
export const bulkPatronStatus = (ids, cardStatus) =>
  api('/patrons/manage/bulk-status', { method: 'POST', body: { ids, cardStatus } });
export const bulkPatronRemind = (ids) =>
  api('/patrons/manage/bulk-remind', { method: 'POST', body: { ids } });

export function patronForm(p = {}) {
  return {
    studentCode: p.studentCode || '',
    fullName: p.fullName || '',
    className: p.className || '',
    cardBarcode: p.cardBarcode || '',
    email: p.email || '',
    phone: p.phone || '',
    parentName: p.parentName || '',
    parentPhone: p.parentPhone || '',
    homeroomTeacher: p.homeroomTeacher || '',
    address: p.address || '',
    cardStatus: p.cardStatus || 'active',
    cardExpiresAt: p.cardExpiresAt || '',
    patronType: p.patronType?.documentId || '',
    userId: p.user?.id || '',
  };
}

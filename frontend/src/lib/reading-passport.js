import { api } from './api';

const endpoint = (id) => `/loan-items/me/${encodeURIComponent(id)}/reading-passport`;

export const fetchReadingPassport = (id) => api(endpoint(id)).then((response) => response.data);
export const saveReadingPassport = (id, note, page) =>
  api(endpoint(id), { method: 'PUT', body: { note, page } }).then((response) => response.data);

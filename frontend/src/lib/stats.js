import { api, qs } from './api';

export const getDashboardStats = () => api('/stats/dashboard');

export const getRecentTransactions = (query = {}) =>
  api(`/stats/recent-transactions?${qs(query)}`);

export const remindLoanItems = (loanItemIds) =>
  api('/notifications/remind', { method: 'POST', body: { loanItemIds } });

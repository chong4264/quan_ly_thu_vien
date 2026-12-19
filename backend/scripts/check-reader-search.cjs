// Compile backend first. All fixtures live in a disposable local PostgreSQL database.
const assert = require('node:assert/strict');
const path = require('node:path');
const crypto = require('node:crypto');
const { Client } = require('pg');
const { loadIntegrationEnvironment, assertTestBackend } = require('./integration-test-support.cjs');
loadIntegrationEnvironment();
const appDir = path.resolve(__dirname, '..');
const database = `reader_search_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
assert.equal(process.env.DATABASE_CLIENT, 'postgres');
assert.ok(!process.env.DATABASE_URL);
assert.ok(['127.0.0.1', 'localhost', '::1'].includes(process.env.DATABASE_HOST));
const connection = { host: process.env.DATABASE_HOST, port: Number(process.env.DATABASE_PORT || 5432),
  user: process.env.DATABASE_USERNAME, password: process.env.DATABASE_PASSWORD };
const admin = new Client({ ...connection, database: 'postgres' });
let app, created = false, token, base;
const ui = process.argv.includes('--ui');
const password = ui ? 'SearchCheck-Only!2026' : crypto.randomBytes(20).toString('hex') + '!A1';
const docs = (name) => app.documents(`api::${name}.${name}`);
async function api(route, { method = 'GET', body, anonymous = false, status = 200 } = {}) {
  const res = await fetch(base + '/api' + route, { method,
    headers: { 'Content-Type': 'application/json', ...(token && !anonymous ? { Authorization: 'Bearer ' + token } : {}) },
    body: body ? JSON.stringify(body) : undefined });
  const data = await res.json();
  assert.equal(res.status, status, `${route}: ${JSON.stringify(data)}`);
  return data;
}
const search = (query) => api('/books/search?' + new URLSearchParams(query));
async function main() {
  await admin.connect();
  await admin.query(`CREATE DATABASE "${database}"`); created = true;
  Object.assign(process.env, { DATABASE_NAME: database, DATABASE_SCHEMA: 'public', DATABASE_URL: '',
    NODE_ENV: 'test', HOST: '127.0.0.1', PORT: ui ? '1339' : '0', STRAPI_TELEMETRY_DISABLED: 'true' });
  process.chdir(appDir);
  const testApp = require('@strapi/strapi').createStrapi({ appDir, distDir: path.join(appDir, 'dist'), serveAdminPanel: false });
  console.log(`[test target] ${assertTestBackend(testApp, database)}`);
  app = testApp;
  await app.load();
  await new Promise((resolve) => app.server.listen(ui ? 1339 : 0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${app.server.httpServer.address().port}`;
  const role = await app.db.query('plugin::users-permissions.role').findOne({ where: { type: 'reader' } });
  await app.plugin('users-permissions').service('user').add({ username: 'search.reader', email: 'search.reader@example.test', password,
    provider: 'local', confirmed: true, blocked: false, role: role.id });
  token = (await api('/auth/local', { method: 'POST', body: { identifier: 'search.reader', password }, anonymous: true })).jwt;
  const catA = await docs('category').create({ data: { name: 'Kiểm tra CNTT', code: 'CHECK-CNTT', ddcCode: '991', status: 'active' } });
  const catB = await docs('category').create({ data: { name: 'Kiểm tra Văn học', code: 'CHECK-VH', ddcCode: '992', status: 'active' } });
  const book = (title, category, extra = {}) => docs('book').create({ data: { title, author: 'Tác giả kiểm tra',
    category: category.documentId, language: 'vie', status: 'active', ...extra } });
  const legacy = await book('SearchFixture Clean Code', catA, { author: 'Robert C. Martin', isbn: '9780000000011', language: 'eng' });
  await app.db.query('api::book.book').update({ where: { id: legacy.id }, data: { status: null } });
  const vi = await book('SearchFixture Tiếng Việt', catB);
  await app.db.query('api::book.book').update({ where: { id: vi.id }, data: { language: null, status: null } });
  const borrowed = await book('SearchFixture Đang mượn', catA);
  const damaged = await book('SearchFixture Hỏng', catB);
  const hidden = await book('SearchFixture Ngừng', catA, { status: 'discontinued' });
  let sequence = 0;
  const copy = (b, circulationStatus = 'available', condition = 'new') => docs('copy').create({ data: {
    accessionNo: `SEARCH-ACC-${++sequence}`, barcode: `SEARCH-BC-${sequence}`, book: b.documentId, circulationStatus, condition } });
  for (let i = 0; i < 21; i++) await copy(legacy);
  await copy(borrowed, 'borrowed'); await copy(damaged, 'available', 'damaged'); await copy(hidden);
  for (let i = 0; i < 9; i++) await book(`SearchFixture Khác ${i}`, catB);
  const all = await search({ q: 'SearchFixture', pageSize: '48', available: '0' });
  assert.equal(all.meta.pagination.total, 13);
  assert.equal(all.data.find(b => b.documentId === legacy.documentId).availableCopies, 21);
  assert.ok(!all.data.some(b => b.documentId === hidden.documentId));
  const available = await search({ q: 'SearchFixture', available: '1' });
  assert.equal(available.meta.pagination.total, 1);
  assert.equal(available.data[0].documentId, legacy.documentId);
  assert.equal(available.data[0].totalCopies, 21);
  const stockedCatalog = await search({ q: '', category: '', language: '', available: '1', sort: 'newest', page: '1', pageSize: '12' });
  assert.ok(stockedCatalog.data.some(b => b.documentId === legacy.documentId));
  assert.ok(stockedCatalog.data.every(b => b.availableCopies > 0));
  const stockedVietnamese = await search({ q: '', category: '', language: 'vie', available: '1', sort: 'newest', page: '1', pageSize: '12' });
  assert.ok(stockedVietnamese.data.every(b => b.availableCopies > 0 && b.language === 'vie'));
  assert.equal((await search({ q: 'SearchFixture', category: catB.documentId, available: '1' })).data.length, 0);
  assert.equal((await search({ q: 'SearchFixture', category: catB.documentId })).meta.pagination.total, 11);
  assert.equal((await search({ q: 'SearchFixture', category: catA.documentId })).meta.pagination.total, 2);
  assert.equal((await search({ q: '978-000-000-0011' })).data[0].documentId, legacy.documentId);
  assert.ok((await search({ q: 'Robert Martin', available: '1' })).data.some(b => b.documentId === legacy.documentId));
  assert.equal((await search({ q: 'SearchFixture', language: 'eng' })).meta.pagination.total, 1);
  assert.equal((await search({ q: 'SearchFixture', language: 'vie' })).meta.pagination.total, 12);
  assert.equal((await api(`/books/${legacy.documentId}/detail`)).data.totalCopies, 21);
  const first = await search({ q: 'SearchFixture', pageSize: '12' });
  const second = await search({ q: 'SearchFixture', pageSize: '12', page: '2' });
  assert.equal(first.data.length, 12); assert.equal(second.data.length, 1);
  assert.ok(!first.data.some(b => b.documentId === second.data[0].documentId));
  assert.equal((await search({ q: 'SearchFixture', pageSize: '12', page: '999' })).meta.pagination.page, 2);
  const facets = await api('/books/facets');
  assert.equal(facets.categories.find(c => c.documentId === catA.documentId).count, 2);
  assert.equal(facets.categories.find(c => c.documentId === catB.documentId).count, 11);
  assert.equal((await search({ q: 'SearchFixture-not-found' })).meta.pagination.total, 0);
  await api('/books/search', { anonymous: true, status: 403 });
  console.log('PASS reader HTTP search: legacy books, keywords/ISBN/author, category, combined availability, languages, facets, physical copy counts, empty results, pagination and anonymous protection.');
  if (ui) {
    console.log('UI_READY http://127.0.0.1:1339 / search.reader / SearchCheck-Only!2026 — press Enter to clean up.');
    await new Promise(resolve => { process.stdin.resume(); process.stdin.once('data', resolve); });
    process.stdin.pause();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; }).finally(async () => {
  try {
    try { if (app) await app.destroy(); } finally {
      if (created) {
        assert.match(database, /^reader_search_\d+_[a-f0-9]{8}$/);
        await admin.query('SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname=$1 AND pid<>pg_backend_pid()', [database]);
        await admin.query(`DROP DATABASE "${database}"`);
        console.log('Removed disposable reader search database.');
      }
    }
  } finally { await admin.end(); }
});

// Every fixture and backend instance belongs to a newly created disposable database.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const path = require('node:path');
const fs = require('node:fs');
const { Client } = require('pg');
const { loadIntegrationEnvironment, assertTestBackend } = require('./integration-test-support.cjs');
loadIntegrationEnvironment();
assert.equal(process.env.DATABASE_CLIENT, 'postgres');
assert.ok(['127.0.0.1', 'localhost', '::1'].includes(process.env.DATABASE_HOST));
assert.ok(!process.env.DATABASE_URL);
const database = `reading_passport_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
const appDir = path.resolve(__dirname, '..');
const admin = new Client({ host: process.env.DATABASE_HOST, port: Number(process.env.DATABASE_PORT || 5432),
  user: process.env.DATABASE_USERNAME, password: process.env.DATABASE_PASSWORD, database: 'postgres', connectionTimeoutMillis: 5000 });
let app, base, created = false;
const groups = [];
const password = `Passport-${crypto.randomBytes(20).toString('hex')}!A1`;
const docs = name => app.documents(`api::${name}.${name}`);
const verify = message => { groups.push(message); console.log(`PASS ${message}`); };
async function request(route, token, method = 'GET', body, status = 200) {
  const response = await fetch(`${base}/api${route}`, {
    method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  assert.equal(response.status, status, `${method} ${route}: ${data.error?.message || response.status}`);
  return data;
}
async function account(name, type) {
  const role = await app.db.query('plugin::users-permissions.role').findOne({ where: { type } });
  const user = await app.plugin('users-permissions').service('user').add({
    username: `passport.${name}`, email: `passport.${name}@example.test`, password,
    provider: 'local', confirmed: true, blocked: false, role: role.id,
  });
  const login = await request('/auth/local', null, 'POST', { identifier: user.email, password, deviceId: crypto.randomUUID() });
  return { ...user, token: login.jwt };
}
const route = item => `/loan-items/me/${item.documentId || item}/reading-passport`;
const noPrivateNotes = (value, markers) => {
  const serialized = JSON.stringify(value);
  for (const field of ['readingNote', 'readingPage', 'readingNoteUpdatedAt', ...markers]) assert.ok(!serialized.includes(field), `Private field leaked: ${field}`);
};

async function main() {
  await admin.connect();
  await admin.query(`CREATE DATABASE "${database}"`); created = true;
  Object.assign(process.env, { DATABASE_NAME: database, DATABASE_SCHEMA: 'public', DATABASE_URL: '',
    NODE_ENV: 'test', HOST: '127.0.0.1', PORT: '0', STRAPI_TELEMETRY_DISABLED: 'true' });
  process.chdir(appDir);
  const testApp = require('@strapi/strapi').createStrapi({ appDir, distDir: path.join(appDir, 'dist'), serveAdminPanel: false });
  console.log(`[test target] ${assertTestBackend(testApp, database)}`);
  app = testApp; await app.load();
  await new Promise(resolve => app.server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${app.server.httpServer.address().port}`;
  const staff = await account('staff', 'librarian');
  const a = await account('a', 'reader');
  const b = await account('b', 'authenticated');
  const unlinked = await account('unlinked', 'reader');
  const type = await docs('patron-type').create({ data: { name: 'Passport fixture', maxBooks: 5, loanDays: 21, maxRenewals: 1, renewDays: 7 } });
  const patron = async (user, suffix) => (await request('/patrons/manage', staff.token, 'POST', { data: {
    fullName: `Passport Reader ${suffix}`, studentCode: `PASSPORT-${suffix}`, cardBarcode: `PASSPORT-CARD-${suffix}`,
    cardStatus: 'active', patronType: type.documentId, userId: user.id,
  } }, 201)).data;
  const pa = await patron(a, 'A'); const pb = await patron(b, 'B');
  const book = await docs('book').create({ data: { title: 'PassportFixture — Một điều để nhớ', author: 'Passport Fixture', status: 'active', allowHomeLoan: true, pages: 240 } });
  const copies = [];
  for (let n = 1; n <= 2; n++) copies.push(await docs('copy').create({ data: {
    book: book.documentId, accessionNo: `PASSPORT-ACC-${n}`, barcode: `PASSPORT-BC-${n}`, condition: 'good', circulationStatus: 'available',
  } }));
  // Legacy returns have no new passport fields and one uses only the receipt timestamp.
  const oldLoan = await docs('loan').create({ data: { code: 'PASSPORT-LEGACY', loanedAt: '2020-03-01T09:00:00.000Z', status: 'returned', patron: pa.documentId } });
  const legacy = await docs('loan-item').create({ data: { loan: oldLoan.documentId, copy: copies[0].documentId, dueDate: '2020-03-15', status: 'returned', returnedAt: '2020-03-05T12:34:56.000Z' } });
  const receiptOnly = await docs('loan-item').create({ data: { loan: oldLoan.documentId, copy: copies[1].documentId, dueDate: '2020-03-15', status: 'returned' } });
  await docs('return-receipt').create({ data: { code: 'PASSPORT-OLD-RECEIPT', loanItem: receiptOnly.documentId, returnedAt: '2020-03-06T10:11:12.000Z' } });
  const checkout = async (p, list) => request('/loans/checkout', staff.token, 'POST', { patronBarcode: p.cardBarcode, copyBarcodes: list.map(c => c.barcode) });
  const first = await checkout(pa, copies);
  const firstItems = await docs('loan-item').findMany({ filters: { loan: { documentId: first.loan.documentId } }, populate: { copy: true } });
  const i1 = firstItems.find(i => i.copy.documentId === copies[0].documentId);
  const i2 = firstItems.find(i => i.copy.documentId === copies[1].documentId);
  const get = async (item, user = a) => (await request(route(item), user.token)).data;
  const put = async (item, note, page = null, user = a) => (await request(route(item), user.token, 'PUT', { note, page })).data;
  assert.equal((await get(i1)).note.text, '');
  assert.equal((await get(i1)).stamp, null);
  const before = await docs('loan-item').count();
  const saved = await put(i1, 'PRIVATE-PASSPORT-A-first', 12);
  assert.equal(saved.note.page, 12); assert.ok(saved.note.updatedAt);
  assert.deepEqual((await get(i1)).note, saved.note);
  const persisted = await app.db.query('api::loan-item.loan-item').findOne({ where: { documentId: i1.documentId } });
  assert.equal(persisted.readingNote, 'PRIVATE-PASSPORT-A-first'); assert.equal(persisted.readingPage, 12);
  verify('Save then fetch again persists note/page in PostgreSQL, scoped to one loan item');

  await put(i1, 'PRIVATE-PASSPORT-A-edited', 13);
  await put(i1, 'PRIVATE-PASSPORT-A-edited', 13);
  assert.equal((await get(i1)).note.text, 'PRIVATE-PASSPORT-A-edited');
  assert.equal((await get(i2)).note.text, '');
  assert.equal(await docs('loan-item').count(), before);
  await Promise.all([put(i1, 'PRIVATE-PASSPORT-A-concurrent-1', 14), put(i1, 'PRIVATE-PASSPORT-A-concurrent-2', 15)]);
  assert.equal(await docs('loan-item').count(), before);
  assert.ok(['PRIVATE-PASSPORT-A-concurrent-1', 'PRIVATE-PASSPORT-A-concurrent-2'].includes((await get(i1)).note.text));
  await put(i1, 'PRIVATE-PASSPORT-A-prior', 16);
  verify('Edits, retries and concurrent saves update the same row without duplicating notes');

  for (const invalid of [-1, 0, 1.5, 2147483648, '12']) await request(route(i1), a.token, 'PUT', { note: 'invalid', page: invalid }, 400);
  await request(route(i1), a.token, 'PUT', { note: 'x'.repeat(4001), page: null }, 400);
  await request(route(i1), a.token, 'PUT', { note: 'forged', page: null, patron: pb.documentId }, 400);
  assert.equal((await get(i1)).note.text, 'PRIVATE-PASSPORT-A-prior');
  await put(i2, 'A page is optional'); assert.equal((await get(i2)).note.page, null);
  await put(i2, ''); assert.equal((await get(i2)).note.updatedAt, null);
  verify('Optional page, clearing and input limits work; forged owner fields are rejected');

  await request(route(i1), null, 'GET', undefined, 403);
  await request(route(i1), b.token, 'GET', undefined, 404);
  await request(route(i1), b.token, 'PUT', { note: 'steal', page: null }, 404);
  await request(route(i1), unlinked.token, 'GET', undefined, 404);
  await request(route(i1), staff.token, 'GET', undefined, 403);
  assert.equal((await get(i1)).note.text, 'PRIVATE-PASSPORT-A-prior');
  verify('Anonymous, other readers, unlinked users and staff cannot access a reader note');

  const unchanged = (await docs('loan-item').findOne({ documentId: legacy.documentId })).updatedAt;
  assert.equal((await get(legacy)).stamp.returnedAt, '2020-03-05T12:34:56.000Z');
  assert.equal((await get(legacy)).stamp.note.text, '');
  assert.equal((await get(receiptOnly)).stamp.returnedAt, '2020-03-06T10:11:12.000Z');
  assert.equal((await docs('loan-item').findOne({ documentId: legacy.documentId })).updatedAt, unchanged);
  verify('Legacy returns and receipt-only timestamps produce stamps without creating events or changing old rows');

  const returned = await request('/loans/return', staff.token, 'POST', { loanItemId: i1.documentId, returnCondition: 'normal' });
  const stamp = (await get(i1)).stamp;
  assert.equal(stamp.returnedAt, returned.returnReceipt.returnedAt);
  assert.equal(stamp.loanedAt, first.loan.loanedAt);
  assert.equal(stamp.title, book.title); assert.equal(stamp.note.text, 'PRIVATE-PASSPORT-A-prior');
  assert.equal((await get(i2)).stamp, null);
  assert.equal((await docs('loan').findOne({ documentId: first.loan.documentId })).status, 'borrowing');
  const history = await request('/loan-items/me/history', a.token);
  assert.equal(history.data.find(r => r.loanItemId === i1.documentId).isReturned, true);
  assert.equal(history.data.find(r => r.loanItemId === i2.documentId).isReturned, false);
  assert.equal(history.data.find(r => r.loanItemId === receiptOnly.documentId).returnedAt, '2020-03-06T10:11:12.000Z');
  verify('A partially returned multi-copy loan gives a stamp only to its actually returned item');

  const { checkReadingPassportBrowser } = require('./reading-passport-browser.cjs');
  for (const message of await checkReadingPassportBrowser({ base, a, b,
    partial: { returnedId: i1.documentId, activeId: i2.documentId } })) verify(message);

  const second = await checkout(pb, [copies[0]]);
  const [bItem] = await docs('loan-item').findMany({ filters: { loan: { documentId: second.loan.documentId } } });
  assert.equal((await get(bItem, b)).previous, null);
  await put(bItem, 'PRIVATE-PASSPORT-B-own', 20, b);
  await request(route(bItem), a.token, 'GET', undefined, 404);
  await request(route(bItem), a.token, 'PUT', { note: 'steal B', page: 1 }, 404);
  verify('Two readers of the same title keep independent notes and cannot read or overwrite each other');

  await request('/loans/return', staff.token, 'POST', { loanItemId: i2.documentId, returnCondition: 'normal' });
  const again = await checkout(pa, [copies[1]]);
  const [newItem] = await docs('loan-item').findMany({ filters: { loan: { documentId: again.loan.documentId } } });
  const reborrowed = await get(newItem);
  assert.equal(reborrowed.note.text, '');
  assert.equal(reborrowed.previous.loanItemId, i1.documentId);
  assert.equal(reborrowed.previous.note.text, 'PRIVATE-PASSPORT-A-prior');
  assert.ok(reborrowed.previous.note.updatedAt);
  assert.notEqual(i1.copy.documentId, copies[1].documentId);
  await put(newItem, 'PRIVATE-PASSPORT-A-new', null);
  assert.equal((await get(i1)).note.text, 'PRIVATE-PASSPORT-A-prior');
  assert.equal((await get(newItem)).note.text, 'PRIVATE-PASSPORT-A-new');
  // Editing an old note after a reborrow must not make the newer loan its predecessor.
  await put(i1, 'PRIVATE-PASSPORT-A-prior-edited', 17);
  assert.equal((await get(i1)).previous, null);
  assert.equal((await get(newItem)).previous.note.text, 'PRIVATE-PASSPORT-A-prior-edited');
  verify('Reborrowing another physical copy finds the prior note by patron/title and keeps the new visit separate');

  for (const sharedRoute of [
    `/loan-items/by-patron?barcode=${pa.cardBarcode}`,
    '/loans/admin-list?pageSize=100', `/loans/${first.loan.documentId}/print`,
    '/loans/shift-history', '/return-receipts/shift-history', '/loans/dashboard', '/loans/reports',
  ]) noPrivateNotes(await request(sharedRoute, staff.token), ['PRIVATE-PASSPORT-']);
  for (const reader of [a, b]) {
    noPrivateNotes(await request('/loan-items/me/current', reader.token), ['PRIVATE-PASSPORT-']);
    noPrivateNotes(await request('/loan-items/me/history', reader.token), ['PRIVATE-PASSPORT-']);
  }
  verify('Shared staff lists, printouts, reports and reader lists never serialize private note fields/content');

  const browserGroups = await checkReadingPassportBrowser({ base, a, b, newItem, oldItem: i1, legacy, activeB: bItem });
  for (const message of browserGroups) verify(message);
  const afterBrowser = await get(newItem);
  assert.equal(afterBrowser.note.text, 'PRIVATE-PASSPORT-A-browser');
  assert.equal(afterBrowser.note.page, 22);
  console.log(`Completed ${groups.length} reading passport groups in disposable PostgreSQL database.`);
}

main().catch(error => { console.error(error); process.exitCode = 1; }).finally(async () => {
  try {
    if (app) await app.destroy();
    if (created) {
      assert.match(database, /^reading_passport_\d+_[a-f0-9]{8}$/);
      await admin.query('SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname=$1 AND pid<>pg_backend_pid()', [database]);
      await admin.query(`DROP DATABASE "${database}"`);
      console.log('Removed disposable reading passport database.');
    }
    if (process.env.READING_PASSPORT_RESULTS) fs.writeFileSync(process.env.READING_PASSPORT_RESULTS,
      JSON.stringify({ passed: !process.exitCode, database, groups, exitCode: process.exitCode || 0 }, null, 2));
  } finally { await admin.end(); }
});

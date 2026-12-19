// Compare the Content Manager behavior before/after the patch in a disposable PostgreSQL database.
// Compile the backend before running this script. Use --expect-unpatched on the original dependency.
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const { Client } = require('pg');

const appDir = path.resolve(__dirname, '..');
require('dotenv').config({ path: path.join(appDir, '.env'), quiet: true });

const expectUnpatched = process.argv.includes('--expect-unpatched');
const database = `cm_locale_check_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
const env = process.env;
assert.equal(env.DATABASE_CLIENT, 'postgres');
assert.ok(['localhost', '127.0.0.1', '::1'].includes(env.DATABASE_HOST));
assert.ok(!env.DATABASE_URL, 'Use a local PostgreSQL connection without DATABASE_URL.');
const maintenance = new Client({
  host: env.DATABASE_HOST, port: Number(env.DATABASE_PORT || 5432),
  user: env.DATABASE_USERNAME, password: env.DATABASE_PASSWORD, database: 'postgres',
});

const article = 'api::locale-check-article.locale-check-article';
const homepage = 'api::locale-check-homepage.locale-check-homepage';
const product = 'api::locale-check-product.locale-check-product';
const book = 'api::book.book';
let app, base, token, temporaryDist;
let createdDatabase = false;

function scaffold(name, pluralName, { kind = 'collectionType', localized = false } = {}) {
  const directory = path.join(temporaryDist, 'src', 'api', name, 'content-types', name);
  fs.mkdirSync(directory, { recursive: true });
  fs.writeFileSync(path.join(directory, 'schema.json'), JSON.stringify({
    kind,
    collectionName: name.replaceAll('-', '_') + 's',
    info: { singularName: name, pluralName, displayName: name },
    options: { draftAndPublish: true },
    pluginOptions: { i18n: { localized } },
    attributes: {
      title: { type: 'string', pluginOptions: { i18n: { localized } } },
    },
  }, null, 2));
}

function prepareFixtures() {
  const compiled = path.join(appDir, 'dist');
  assert.ok(fs.existsSync(path.join(compiled, 'src', 'index.js')), 'Compile the backend first.');
  const tempParent = path.join(appDir, '.tmp');
  fs.mkdirSync(tempParent, { recursive: true });
  temporaryDist = fs.mkdtempSync(path.join(tempParent, 'cm-locale-check-'));
  fs.cpSync(path.join(compiled, 'config'), path.join(temporaryDist, 'config'), { recursive: true });
  fs.cpSync(path.join(compiled, 'src'), path.join(temporaryDist, 'src'), { recursive: true });
  scaffold('locale-check-article', 'locale-check-articles');
  scaffold('locale-check-homepage', 'locale-check-homepages', { kind: 'singleType' });
  scaffold('locale-check-product', 'locale-check-products', { localized: true });
}

async function request(method, route, { body, expected = 200, authenticated = true } = {}) {
  const response = await fetch(base + route, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token && authenticated ? { Authorization: 'Bearer ' + token } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const data = await response.json().catch(() => ({}));
  assert.equal(response.status, expected, `${method} ${route}: ${JSON.stringify(data.error || data)}`);
  return data;
}

const collectionPath = (uid) => `/content-manager/collection-types/${uid}`;
const withLocale = (route, locale) => locale === undefined ? route : `${route}?${new URLSearchParams({ locale })}`;
const deleteEntry = (uid, id, locale, expected = 200) =>
  request('DELETE', withLocale(`${collectionPath(uid)}/${id}`, locale), { expected });
const countRows = (uid, documentId) =>
  app.db.query(uid).count({ where: { documentId } });

async function createArticle(publish) {
  const doc = await app.documents(article).create({ data: { title: 'Locale regression fixture' } });
  if (publish) await app.documents(article).publish({ documentId: doc.documentId });
  return doc.documentId;
}

async function main() {
  prepareFixtures();
  await maintenance.connect();
  await maintenance.query(`CREATE DATABASE "${database}"`);
  createdDatabase = true;
  Object.assign(env, {
    DATABASE_CLIENT: 'postgres', DATABASE_NAME: database, DATABASE_SCHEMA: 'public', DATABASE_URL: '',
    HOST: '127.0.0.1', PORT: '0', NODE_ENV: 'test', STRAPI_TELEMETRY_DISABLED: 'true',
  });
  process.chdir(appDir);
  const { createStrapi } = require('@strapi/strapi');
  app = await createStrapi({ appDir, distDir: temporaryDist, serveAdminPanel: false }).load();
  await new Promise(resolve => app.server.listen(0, '127.0.0.1', resolve));
  base = `http://127.0.0.1:${app.server.httpServer.address().port}`;
  const registration = await request('POST', '/admin/register-admin', {
    body: {
      firstname: 'Locale', lastname: 'Check', email: 'locale.check@example.test',
      password: `Check-${crypto.randomBytes(16).toString('hex')}!A1`,
      deviceId: crypto.randomUUID(),
    },
    authenticated: false,
  });
  token = registration.data.accessToken || registration.data.token;
  assert.ok(token, 'The temporary Strapi admin has an access token.');

  // Non-localized collection with draft/published rows: missing locale, wildcard, explicit locale.
  for (const publish of [false, true]) {
    for (const locale of [undefined, '*', 'en']) {
      const id = await createArticle(publish);
      const before = publish ? 2 : 1;
      assert.equal(await countRows(article, id), before);
      const failBeforePatch = expectUnpatched && locale === 'en';
      await deleteEntry(article, id, locale, failBeforePatch ? 404 : 200);
      assert.equal(await countRows(article, id), failBeforePatch ? before : 0);
      console.log(`PASS collection ${publish ? 'published' : 'draft'}, locale=${locale ?? '(omitted)'}: ${failBeforePatch ? 404 : 200}`);
    }
  }

  // Non-localized Single Type and bulk actions.
  const home = await app.documents(homepage).create({ data: { title: 'Home fixture' } });
  await request('DELETE', withLocale(`/content-manager/single-types/${homepage}`, 'en'), {
    expected: expectUnpatched ? 404 : 200,
  });
  assert.equal(await countRows(homepage, home.documentId), expectUnpatched ? 1 : 0);
  console.log(`PASS single type locale=en: ${expectUnpatched ? 404 : 200}`);

  const bulkIds = await Promise.all([createArticle(true), createArticle(false)]);
  const untouched = await createArticle(false);
  const bulk = await request('POST', `${collectionPath(article)}/actions/bulkDelete`, {
    body: { documentIds: bulkIds, locale: 'en' }, expected: expectUnpatched ? 404 : 200,
  });
  if (!expectUnpatched) assert.equal(bulk.count, 2);
  assert.equal(await countRows(article, bulkIds[0]), expectUnpatched ? 2 : 0);
  assert.equal(await countRows(article, bulkIds[1]), expectUnpatched ? 1 : 0);
  assert.equal(await countRows(article, untouched), 1);
  console.log(`PASS bulk delete locale=en: ${expectUnpatched ? 404 : 200}, unrelated document retained`);

  const publishedId = await createArticle(true);
  const unpublish = await request('POST', `${collectionPath(article)}/actions/bulkUnpublish`, {
    body: { documentIds: [publishedId], locale: 'en' },
  });
  assert.equal(unpublish.count, expectUnpatched ? 0 : 1);
  assert.equal(await countRows(article, publishedId), expectUnpatched ? 2 : 1);
  assert.ok(await app.documents(article).findOne({ documentId: publishedId, status: 'draft' }));
  assert.equal(Boolean(await app.documents(article).findOne({
    documentId: publishedId, status: 'published',
  })), expectUnpatched);
  console.log(`PASS bulk unpublish locale=en: ${unpublish.count} unpublished, draft retained`);

  // Localized content must keep other languages when one locale is removed.
  await app.plugin('i18n').service('locales').create({ name: 'French (fr)', code: 'fr' });
  const en = await app.documents(product).create({ data: { title: 'English' }, locale: 'en' });
  await app.documents(product).update({ documentId: en.documentId, locale: 'fr', data: { title: 'Français' } });
  assert.equal(await countRows(product, en.documentId), 2);
  await deleteEntry(product, en.documentId, 'en');
  assert.equal(await app.db.query(product).count({ where: { documentId: en.documentId, locale: 'en' } }), 0);
  assert.equal(await app.db.query(product).count({ where: { documentId: en.documentId, locale: 'fr' } }), 1);
  await deleteEntry(product, en.documentId, 'en', 404);
  console.log('PASS localized delete preserves fr and returns 404 for the now-missing en locale');

  // Compare with the library's real Book schema (i18n off, Draft & Publish off).
  const libraryBook = await app.documents(book).create({ data: { title: 'Locale regression book', author: 'Test' } });
  const row = await app.db.query(book).findOne({ where: { documentId: libraryBook.documentId } });
  assert.equal(row.locale, null);
  await deleteEntry(book, libraryBook.documentId, 'en', expectUnpatched ? 404 : 200);
  assert.equal(await countRows(book, libraryBook.documentId), expectUnpatched ? 1 : 0);
  console.log(`PASS library Book schema locale=en: ${expectUnpatched ? 404 : 200}`);

  const protectedBook = await app.documents(book).create({ data: { title: 'Protected book', author: 'Test' } });
  await app.documents('api::copy.copy').create({ data: {
    accessionNo: 'CM-LOCALE-CHECK', barcode: 'CM-LOCALE-CHECK', book: protectedBook.documentId,
  } });
  await deleteEntry(book, protectedBook.documentId, expectUnpatched ? '*' : 'en', 400);
  assert.equal(await countRows(book, protectedBook.documentId), 1);
  await deleteEntry(article, 'missingdocumentid00000000', 'en', 404);
  await request('DELETE', withLocale(`${collectionPath(article)}/${untouched}`, 'en'), {
    authenticated: false, expected: 401,
  });
  assert.equal(await countRows(article, untouched), 1);
  console.log('PASS genuine 404, administrator authentication and library copy-protection still apply');
  console.log(expectUnpatched ? 'Original defect reproduced.' : 'All Content Manager locale regressions passed.');
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
}).finally(async () => {
  try {
    try {
      if (app) await app.destroy();
    } finally {
      if (createdDatabase) {
        assert.match(database, /^cm_locale_check_\d+_[a-f0-9]{8}$/);
        await maintenance.query('SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE datname=$1 AND pid<>pg_backend_pid()', [database]);
        await maintenance.query(`DROP DATABASE "${database}"`);
        console.log('Removed temporary PostgreSQL database.');
      }
    }
  } finally {
    await maintenance.end();
    if (temporaryDist) {
      const root = fs.realpathSync(path.join(appDir, '.tmp'));
      const target = fs.realpathSync(temporaryDist);
      const relative = path.relative(root, target);
      assert.match(relative, /^cm-locale-check-[^\\/]+$/);
      assert.ok(path.resolve(root, relative) === path.resolve(target));
      fs.rmSync(target, { recursive: true, force: true });
    }
  }
});

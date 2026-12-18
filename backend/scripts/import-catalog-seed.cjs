// Import only the catalog from src/index.ts; do not run account/loan demo seed.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const crypto = require('node:crypto');
const ts = require('typescript');
const { Client } = require('pg');
const root = path.resolve(__dirname, '..');
require('dotenv').config({ path: path.join(root, '.env'), quiet: true });
const source = ts.createSourceFile('index.ts', fs.readFileSync(path.join(root, 'src/index.ts'), 'utf8'), ts.ScriptTarget.Latest, true);
let literal;
source.forEachChild((node) => {
  if (ts.isVariableStatement(node)) for (const decl of node.declarationList.declarations) {
    if (decl.name.getText(source) === 'seedData') literal = decl.initializer.getText(source);
  }
});
if (!literal) throw new Error('Missing seedData');
const data = vm.runInNewContext(`(${literal})`, Object.create(null), { timeout: 1000 });
const normalize = (s) => String(s || '').normalize('NFC').replace(/[’‘]/g, "'").trim().toLocaleLowerCase('vi');
const id = () => crypto.randomBytes(12).toString('hex');
const apply = process.argv.includes('--apply');
async function main() {
  if (process.env.DATABASE_CLIENT !== 'postgres') throw new Error('Requires explicit postgres configuration');
  const c = new Client({ connectionString: process.env.DATABASE_URL || undefined,
    host: process.env.DATABASE_HOST, port: Number(process.env.DATABASE_PORT || 5432),
    database: process.env.DATABASE_NAME, user: process.env.DATABASE_USERNAME, password: process.env.DATABASE_PASSWORD });
  await c.connect();
  try {
    await c.query('BEGIN');
    await c.query("SELECT set_config('search_path', quote_ident($1), true)", [process.env.DATABASE_SCHEMA || 'public']);
    await c.query('LOCK TABLE books, categories, books_category_lnk IN SHARE ROW EXCLUSIVE MODE');
    const books = (await c.query('SELECT * FROM books ORDER BY id')).rows;
    const categories = (await c.query('SELECT * FROM categories ORDER BY id')).rows;
    const links = (await c.query('SELECT * FROM books_category_lnk ORDER BY id')).rows;
    let backup;
    if (apply) {
      fs.mkdirSync(path.join(root, '.tmp'), { recursive: true });
      backup = path.join(root, '.tmp', `catalog-before-import-${Date.now()}.json`);
      fs.writeFileSync(backup, JSON.stringify({ database: process.env.DATABASE_NAME, books, categories, links }, null, 2));
    }
    const report = { addedCategories: [], addedBooks: [], existingBooks: [], isbnConflicts: [], backup };
    for (const category of data) {
      let cat = categories.find((v) => normalize(v.code) === normalize(category.code))
        || categories.find((v) => normalize(v.ddc_code) === normalize(category.ddcCode))
        || categories.find((v) => normalize(v.name) === normalize(category.name));
      if (!cat) {
        cat = (await c.query('INSERT INTO categories(document_id,code,name,ddc_code,ddc_class,note,status,created_at,updated_at,published_at) VALUES($1,$2,$3,$4,$5,$6,$7,NOW(),NOW(),NOW()) RETURNING *',
          [id(), category.code, category.name, category.ddcCode, category.ddcClass, category.note, category.status])).rows[0];
        categories.push(cat); report.addedCategories.push(cat.name);
      }
      for (const book of category.books) {
        const existing = books.find((v) => normalize(v.title) === normalize(book.title));
        if (existing) { report.existingBooks.push(existing.title); continue; }
        const collision = books.find((v) => v.isbn === book.isbn);
        if (collision) report.isbnConflicts.push({ title: book.title, isbn: book.isbn, belongsTo: collision.title });
        const created = (await c.query('INSERT INTO books(document_id,title,isbn,author,publisher,publish_year,language,pages,price,abstract,status,allow_home_loan,reference_only,priority_gifted,created_at,updated_at,published_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,\'active\',true,false,false,NOW(),NOW(),NOW()) RETURNING *',
          [id(), book.title, collision ? null : book.isbn, book.author, book.publisher, book.publishYear, book.language, book.pages, book.price, book.description])).rows[0];
        await c.query('INSERT INTO books_category_lnk(book_id,category_id,book_ord) VALUES($1,$2,$3)', [created.id, cat.id, books.length + 1]);
        books.push(created); report.addedBooks.push(created.title);
      }
    }
    await c.query(apply ? 'COMMIT' : 'ROLLBACK');
    console.log(JSON.stringify({ applied: apply, ...report, totalBooks: books.length }, null, 2));
  } catch (error) { await c.query('ROLLBACK'); throw error; }
  finally { await c.end(); }
}
main().catch((error) => { console.error(error.message); process.exitCode = 1; });

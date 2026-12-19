const assert = require('node:assert/strict');
const { test } = require('node:test');
const { assertTestBackend } = require('./integration-test-support.cjs');

test('backend isolation is checked before application load or fixture writes', () => {
  const names = ['NODE_ENV', 'DATABASE_HOST', 'DATABASE_PORT', 'DATABASE_NAME', 'DATABASE_USERNAME', 'DATABASE_PASSWORD', 'DATABASE_URL'];
  const saved = Object.fromEntries(names.map(name => [name, process.env[name]]));
  const database = 'library_check_1234567890_abcdef01';
  Object.assign(process.env, {
    NODE_ENV: 'test', DATABASE_HOST: '127.0.0.1', DATABASE_PORT: '5432',
    DATABASE_NAME: database, DATABASE_USERNAME: 'library_test_runner',
    DATABASE_PASSWORD: 'fixture-secret', DATABASE_URL: '',
  });
  const connection = {
    host: '127.0.0.1', port: 5432, database, user: 'library_test_runner',
    password: 'fixture-secret', schema: 'public', connectionString: '',
  };
  const app = (overrides = {}, client = 'postgres', environment = 'test') => ({
    config: { get: key => key === 'environment' ? environment : { client, connection: { ...connection, ...overrides } } },
  });
  try {
    const safeTarget = assertTestBackend(app(), database);
    assert.ok(safeTarget.includes(database));
    assert.ok(!safeTarget.includes('fixture-secret'));
    assert.throws(() => assertTestBackend(app({ database: 'quanlythuvien' }), database), /disposable database/);
    assert.throws(() => assertTestBackend(app(), 'quanlythuvien'), /disposable integration database/);
    assert.throws(() => assertTestBackend(app({ host: 'db.example.test' }), database), /local PostgreSQL/);
    assert.throws(() => assertTestBackend(app({ port: 5433 }), database), /ports must match/);
    assert.throws(() => assertTestBackend(app({ user: 'group_user' }), database), /users must match/);
    assert.throws(() => assertTestBackend(app({ connectionString: 'postgres://fixture-only' }), database), /DATABASE_URL/);
    assert.throws(() => assertTestBackend(app({}, 'mysql'), database), /must use PostgreSQL/);
    assert.throws(() => assertTestBackend(app({}, 'postgres', 'production'), database), /test environment/);
    const readerDatabase = 'reader_search_1234567890_abcdef01';
    process.env.DATABASE_NAME = readerDatabase;
    assert.ok(assertTestBackend(app({ database: readerDatabase }), readerDatabase).includes(readerDatabase));
    const passportDatabase = 'reading_passport_1234567890_abcdef01';
    process.env.DATABASE_NAME = passportDatabase;
    assert.ok(assertTestBackend(app({ database: passportDatabase }), passportDatabase).includes(passportDatabase));
  } finally {
    for (const name of names) {
      if (saved[name] === undefined) delete process.env[name];
      else process.env[name] = saved[name];
    }
  }
});

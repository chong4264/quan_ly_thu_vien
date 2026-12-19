const assert = require('node:assert/strict');
const path = require('node:path');

const localHosts = new Set(['127.0.0.1', 'localhost', '::1']);
const testDatabaseName = /^(library_check|reader_search|reading_passport)_\d+_[a-f0-9]{8}$/;

function loadIntegrationEnvironment() {
  require('dotenv').config({
    path: process.env.ENV_PATH || path.resolve(__dirname, '../.env'),
    quiet: true,
  });
}

function assertTestBackend(app, database) {
  assert.match(database, testDatabaseName, 'Only a disposable integration database is allowed');
  assert.equal(process.env.NODE_ENV, 'test', 'The process must use NODE_ENV=test');
  assert.equal(app.config.get('environment'), 'test', 'Strapi must use the test environment');
  const config = app.config.get('database.connection');
  assert.equal(config.client, 'postgres', 'The backend must use PostgreSQL');
  const connection = config.connection;
  assert.ok(!connection.connectionString && !process.env.DATABASE_URL, 'DATABASE_URL must be empty');
  assert.ok(localHosts.has(connection.host), 'The backend must use local PostgreSQL');
  assert.equal(connection.host, process.env.DATABASE_HOST || '127.0.0.1', 'Backend and test hosts must match');
  assert.equal(Number(connection.port), Number(process.env.DATABASE_PORT || 5432), 'Backend and test ports must match');
  assert.equal(connection.database, database, 'The backend must target this run\'s disposable database');
  assert.equal(process.env.DATABASE_NAME, database, 'The process must target this run\'s disposable database');
  assert.equal(connection.user, process.env.DATABASE_USERNAME, 'Backend and test users must match');
  assert.ok(connection.password === process.env.DATABASE_PASSWORD, 'Backend and test credentials must match');
  assert.equal(connection.schema, 'public', 'The backend must use the disposable public schema');
  return `NODE_ENV=test client=postgres host=${connection.host} port=${connection.port} database=${database} schema=public`;
}

async function preflight() {
  loadIntegrationEnvironment();
  assert.equal(process.env.DATABASE_CLIENT, 'postgres', 'DATABASE_CLIENT must be postgres');
  assert.ok(localHosts.has(process.env.DATABASE_HOST), 'Only local PostgreSQL is allowed');
  assert.ok(!process.env.DATABASE_URL, 'DATABASE_URL must be empty');
  assert.ok(process.env.DATABASE_USERNAME, 'DATABASE_USERNAME is required');
  assert.ok(process.env.DATABASE_PASSWORD, 'Enter the test role password locally');
  const { Client } = require('pg');
  const client = new Client({
    host: process.env.DATABASE_HOST,
    port: Number(process.env.DATABASE_PORT || 5432),
    user: process.env.DATABASE_USERNAME,
    password: process.env.DATABASE_PASSWORD,
    database: 'postgres',
    ssl: false,
    connectionTimeoutMillis: 5000,
    application_name: 'library_integration_preflight',
  });
  try {
    await client.connect();
    const { rows: [role] } = await client.query(
      'SELECT current_database() AS database, current_user AS username, rolcreatedb, rolsuper FROM pg_roles WHERE rolname = current_user',
    );
    assert.equal(role.database, 'postgres', 'Preflight must connect to the maintenance database');
    assert.ok(role.rolcreatedb || role.rolsuper, 'The test role needs CREATEDB; ask the local PostgreSQL administrator');
    console.log(`Preflight OK: localhost PostgreSQL, user=${role.username}, CREATEDB=yes. No application database was opened.`);
  } finally {
    await client.end();
  }
}

module.exports = { loadIntegrationEnvironment, assertTestBackend, preflight };

if (require.main === module) {
  preflight().catch(error => {
    console.error(`BLOCKED: ${error.message}`);
    process.exitCode = 2;
  });
}

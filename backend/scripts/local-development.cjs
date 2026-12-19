const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const { Client } = require('pg');

const database = process.env.DATABASE_NAME;
assert.match(database || '', /^library_dev_local_\d{8}_\d{6}_[a-f0-9]{8}$/, 'A new private development database name is required');
assert.equal(process.env.DATABASE_CLIENT, 'postgres');
assert.equal(process.env.NODE_ENV, 'development');
assert.ok(['127.0.0.1', 'localhost', '::1'].includes(process.env.DATABASE_HOST));
assert.ok(!process.env.DATABASE_URL, 'DATABASE_URL must be empty');

function client(targetDatabase, applicationName) {
  return new Client({
    host: process.env.DATABASE_HOST,
    port: Number(process.env.DATABASE_PORT),
    user: process.env.DATABASE_USERNAME,
    password: process.env.DATABASE_PASSWORD,
    database: targetDatabase,
    ssl: false,
    connectionTimeoutMillis: 5000,
    application_name: applicationName,
  });
}

async function main() {
  const mode = process.argv[2];
  if (mode === 'create' || mode === 'reuse') {
    // Inspect the compiled project configuration without loading/bootstraping Strapi.
    const app = require('@strapi/strapi').createStrapi({
      appDir: process.cwd(), distDir: path.resolve('dist'), serveAdminPanel: false,
    });
    const config = app.config.get('database.connection');
    assert.equal(app.config.get('environment'), 'development');
    assert.equal(config.client, 'postgres');
    assert.equal(config.connection.database, database);
    assert.equal(config.connection.host, process.env.DATABASE_HOST);
    assert.equal(Number(config.connection.port), Number(process.env.DATABASE_PORT));
    assert.equal(config.connection.user, process.env.DATABASE_USERNAME);
    assert.ok(config.connection.password === process.env.DATABASE_PASSWORD, 'Development credentials must match');
    assert.ok(!config.connection.connectionString);
    assert.equal(config.connection.schema, 'public');
    const admin = client('postgres', 'library_local_dev_setup');
    try {
      await admin.connect();
      const { rows: [role] } = await admin.query('SELECT rolcreatedb, rolsuper FROM pg_roles WHERE rolname=current_user');
      assert.ok(role.rolcreatedb || role.rolsuper, 'The local account needs CREATEDB');
      if (mode === 'create') {
        // Never adopt/reset an existing database unless explicitly reusing the recorded local session.
        await admin.query(`CREATE DATABASE "${database}"`);
        await admin.query(`REVOKE ALL ON DATABASE "${database}" FROM PUBLIC`);
        console.log(`Created private development database: ${database}`);
      } else {
        const { rows: [existing] } = await admin.query('SELECT pg_get_userbyid(datdba) AS owner FROM pg_database WHERE datname=$1', [database]);
        assert.equal(existing?.owner, process.env.DATABASE_USERNAME, 'The recorded development database must belong to this account');
        const connection = client(database, 'library_local_dev_snapshot');
        try {
          await connection.connect();
          const counts = await rowCounts(connection);
          assert.ok(process.env.LOCAL_DEV_BASELINE, 'A baseline path is required for reuse');
          fs.writeFileSync(process.env.LOCAL_DEV_BASELINE, JSON.stringify({ database, counts }, null, 2));
        } finally { await connection.end(); }
        console.log(`Keeping existing development data: ${database}`);
      }
      console.log(`Backend configuration verified: PostgreSQL ${process.env.DATABASE_HOST}:${process.env.DATABASE_PORT}, NODE_ENV=development.`);
    } finally { await admin.end(); }
    return;
  }
  assert.equal(process.argv[2], 'verify');
  const connection = client(database, 'library_local_dev_verification');
  try {
    await connection.connect();
    const { rows: [target] } = await connection.query('SELECT current_database() AS database, current_user AS username');
    assert.equal(target.database, database);
    const { rows } = await connection.query(
      'SELECT pid, application_name, client_addr::text AS client_addr FROM pg_stat_activity WHERE datname=$1 AND application_name=$2 AND pid<>pg_backend_pid()',
      [database, process.env.PGAPPNAME],
    );
    assert.ok(rows.length > 0, 'No running backend connection to the private database was found');
    let rowCountsUnchanged = null;
    if (process.env.LOCAL_DEV_BASELINE) {
      const baseline = JSON.parse(fs.readFileSync(process.env.LOCAL_DEV_BASELINE, 'utf8'));
      assert.equal(baseline.database, database);
      assert.deepEqual(await rowCounts(connection), baseline.counts, 'Existing development row counts must be preserved');
      rowCountsUnchanged = true;
    }
    console.log(JSON.stringify({ verified: true, ...target, backendConnections: rows.length, applicationName: process.env.PGAPPNAME, rowCountsUnchanged }));
  } finally { await connection.end(); }
}

async function rowCounts(connection) {
  const counts = {};
  for (const table of ['books', 'copies', 'patrons', 'loans', 'loan_items', 'return_receipts']) {
    const { rows: [row] } = await connection.query(`SELECT count(*)::int AS count, coalesce(max(id),0)::int AS "maxId" FROM "${table}"`);
    counts[table] = row;
  }
  return counts;
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });

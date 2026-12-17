import { readFileSync, writeFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import pg from 'pg';
import { parse } from 'dotenv';

const secrets = JSON.parse(readFileSync('.local/postgres.json', 'utf8'));
const pairs = [
  { database: 's3t_pulse', role: 's3t_app', password: secrets.appPassword },
  { database: 's3t_pulse_test', role: 's3t_test_app', password: secrets.testPassword },
];
const ownerOptions = { host: '127.0.0.1', port: 5433, user: 'postgres', password: secrets.ownerPassword };
const ownerUrl = database => `postgresql://postgres:${secrets.ownerPassword}@127.0.0.1:5433/${database}`;
const runtimeUrl = item => `postgresql://${item.role}:${item.password}@127.0.0.1:5433/${item.database}`;
const safe = text => {
  let output = text;
  for (const value of Object.values(secrets)) output = output.replaceAll(value, '[redacted]');
  return output;
};
const client = new pg.Client({ ...ownerOptions, database: 'postgres' });
try {
  await client.connect();
  for (const item of pairs) {
    if (!/^[a-f0-9]{64}$/.test(item.password)) throw new Error('Invalid local password file');
    const role = await client.query('SELECT 1 FROM pg_roles WHERE rolname = $1', [item.role]);
    if (!role.rowCount) {
      await client.query(`CREATE ROLE ${item.role} LOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT PASSWORD '${item.password}'`);
    }
    const database = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [item.database]);
    if (!database.rowCount) await client.query(`CREATE DATABASE ${item.database}`);
    const migrated = spawnSync(process.env.ComSpec || 'cmd.exe', ['/d', '/s', '/c', 'npm.cmd run db:migrate -w @s3t/api'], {
      env: { ...process.env, MIGRATION_DATABASE_URL: ownerUrl(item.database) },
      encoding: 'utf8', windowsHide: true,
    });
    process.stdout.write(safe((migrated.stdout || '') + (migrated.stderr || '')));
    if (migrated.status !== 0) throw new Error('Migration failed');
    const databaseOwner = new pg.Client({ ...ownerOptions, database: item.database });
    try {
      await databaseOwner.connect();
      await databaseOwner.query('REVOKE CREATE ON SCHEMA public FROM PUBLIC');
      await databaseOwner.query(readFileSync('apps/api/prisma/runtime-grants.sql', 'utf8').replaceAll('s3t_app', item.role));
    } finally { await databaseOwner.end(); }
    console.log(`Configured ${item.database} with restricted runtime role ${item.role}.`);
  }
  const file = 'apps/api/.env';
  let text = readFileSync(file, 'utf8');
  const current = parse(text);
  const values = {
    DATABASE_URL: runtimeUrl(pairs[0]), MIGRATION_DATABASE_URL: ownerUrl(pairs[0].database),
    MONGODB_URI: 'mongodb://127.0.0.1:27017/s3t_pulse',
  };
  for (const [key, value] of Object.entries(values)) {
    if (current[key] && current[key] !== value) throw new Error(`Refusing to overwrite configured ${key}`);
    const line = `${key}=${JSON.stringify(value)}`;
    const expression = new RegExp(`^${key}=.*$`, 'm');
    text = expression.test(text) ? text.replace(expression, () => line) : text + '\n' + line + '\n';
  }
  writeFileSync(file, text);
  writeFileSync('.local/test.env', [
    `TEST_DATABASE_URL=${runtimeUrl(pairs[1])}`,
    `TEST_MIGRATION_DATABASE_URL=${ownerUrl(pairs[1].database)}`,
    'TEST_MONGODB_URI=mongodb://127.0.0.1:27017/s3t_pulse_test',
  ].join('\n') + '\n', { mode: 0o600 });
  console.log('Local ignored environment files configured; no credentials printed.');
} catch (error) {
  console.error(safe(error instanceof Error ? error.message : 'Local database setup failed'));
  process.exitCode = 1;
} finally { await client.end(); }

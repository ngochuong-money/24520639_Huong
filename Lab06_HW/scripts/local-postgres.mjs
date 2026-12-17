import EmbeddedPostgres from 'embedded-postgres';
import { existsSync, mkdirSync, readFileSync, realpathSync, symlinkSync, writeFileSync } from 'node:fs';
import { createHash, randomBytes } from 'node:crypto';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { spawn } from 'node:child_process';

const workspace = resolve('.');
if (process.platform === 'win32' && [...workspace].some(character => character.charCodeAt(0) > 127) && !process.env.S3T_PG_ASCII_ROOT) {
  // PostgreSQL's restricted-token relaunch cannot encode this workspace name.
  // A temp junction supplies an ASCII spelling; all data stays in the lab.
  const alias = join(tmpdir(), 's3t-pg-' + createHash('sha256').update(workspace).digest('hex').slice(0, 12));
  if (!existsSync(alias)) symlinkSync(workspace, alias, 'junction');
  if (realpathSync(alias) !== realpathSync(workspace)) throw new Error('PostgreSQL alias target mismatch');
  const child = spawn(process.execPath, ['--preserve-symlinks', '--preserve-symlinks-main', join(alias, 'scripts/local-postgres.mjs')], {
    cwd: alias, stdio: 'inherit', env: { ...process.env, S3T_PG_ASCII_ROOT: alias }, windowsHide: true,
  });
  child.once('exit', code => { process.exitCode = code ?? 1; });
} else {
  await startLocalPostgres(process.env.S3T_PG_ASCII_ROOT || workspace);
}

async function startLocalPostgres(root) {
const directory = resolve(root, '.local');
mkdirSync(directory, { recursive: true });
const credentialsPath = resolve(directory, 'postgres.json');
if (!existsSync(credentialsPath)) {
  writeFileSync(credentialsPath, JSON.stringify({
    ownerPassword: randomBytes(32).toString('hex'),
    appPassword: randomBytes(32).toString('hex'),
    testPassword: randomBytes(32).toString('hex'),
  }), { mode: 0o600 });
}
const credentials = JSON.parse(readFileSync(credentialsPath, 'utf8'));
const databaseDir = resolve(directory, 'postgres-data');
const postgres = new EmbeddedPostgres({
  databaseDir, user: 'postgres', password: credentials.ownerPassword,
  port: 5433, persistent: true, authMethod: 'scram-sha-256',
  initdbFlags: ['--encoding=UTF8', '--locale=C'],
  postgresFlags: ['-h', '127.0.0.1'], autoRehydrateSymlinks: true,
  onLog: () => {}, onError: () => {},
});
try {
  if (!existsSync(resolve(databaseDir, 'PG_VERSION'))) await postgres.initialise();
  await postgres.start();
  console.log('Local PostgreSQL ready on 127.0.0.1:5433; data persists in ignored .local.');
  let closing = false;
  const stop = async () => {
    if (closing) return;
    closing = true;
    await postgres.stop();
    process.exit(0);
  };
  process.once('SIGINT', () => void stop());
  process.once('SIGTERM', () => void stop());
} catch {
  console.error('Local PostgreSQL could not start. Check that port 5433 is available and platform binaries are installed.');
  process.exitCode = 1;
}

}

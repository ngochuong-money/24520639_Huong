import { config } from 'dotenv';
import { spawn } from 'node:child_process';
import mongoose from 'mongoose';
config({ path: '.local/test.env' });
const mongoUri = process.env.TEST_MONGODB_URI;
if (!mongoUri || !new URL(mongoUri).pathname.endsWith('_test')) {
  throw new Error('TEST_MONGODB_URI must select an isolated database ending in _test');
}
const mongo = mongoose.createConnection(mongoUri, { serverSelectionTimeoutMS: 5000 });
try {
  await mongo.asPromise();
  const topology = await mongo.db.admin().command({ hello: 1 });
  if (!topology.setName && topology.msg !== 'isdbgrid') {
    throw new Error('Integration tests require a MongoDB replica set or mongos for transactions');
  }
} finally {
  await mongo.close();
}
const command = process.platform === 'win32' ? process.env.ComSpec || 'cmd.exe' : 'sh';
const argumentsList = process.platform === 'win32'
  ? ['/d', '/s', '/c', 'npx.cmd vitest run --config vitest.integration.config.ts']
  : ['-c', 'npx vitest run --config vitest.integration.config.ts'];
const child = spawn(command, argumentsList, { stdio: 'inherit', env: process.env, windowsHide: true });
child.once('exit', code => { process.exitCode = code ?? 1; });

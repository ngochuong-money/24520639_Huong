import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { setTimeout as delay } from 'node:timers/promises';
import { mongo } from 'mongoose';

const root = fileURLToPath(new URL('../../', import.meta.url));
const dataPath = join(root, '.mongodb', 'data');
const uri = 'mongodb://127.0.0.1:27018/admin?directConnection=true';

function findMongod() {
  if (process.env.MONGOD_PATH) return process.env.MONGOD_PATH;
  if (process.platform !== 'win32') return 'mongod';
  const directory = join(process.env.ProgramFiles || 'C:\\Program Files', 'MongoDB', 'Server');
  if (!existsSync(directory)) throw new Error('Install MongoDB Server or set MONGOD_PATH');
  const versions = readdirSync(directory).sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
  for (const version of versions) {
    const executable = join(directory, version, 'bin', 'mongod.exe');
    if (existsSync(executable)) return executable;
  }
  throw new Error('Set MONGOD_PATH to your mongod executable');
}

async function start() {
  const executable = findMongod();
  mkdirSync(dataPath, { recursive: true });
  const database = spawn(executable, [
    '--dbpath', dataPath, '--bind_ip', '127.0.0.1', '--port', '27018',
    '--replSet', 'lab05hw-rs', '--quiet',
    '--logpath', join(root, '.mongodb', 'mongod.log'), '--logappend',
  ], { stdio: 'inherit', windowsHide: true });

  let stopped = false;
  database.on('error', () => {
    stopped = true;
    console.error('Could not start mongod. Check MONGOD_PATH.');
    process.exitCode = 1;
  });
  database.on('exit', code => {
    stopped = true;
    if (code) process.exitCode = 1;
  });

  const stop = () => {
    if (!stopped) database.kill();
  };
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);

  try {
    for (let attempt = 0; attempt < 30 && !stopped; attempt += 1) {
      const client = new mongo.MongoClient(uri, { serverSelectionTimeoutMS: 500 });
      try {
        await client.connect();
        const admin = client.db('admin');
        try {
          await admin.command({ replSetGetStatus: 1 });
        } catch (error) {
          if (error.code !== 94) throw error;
          await admin.command({ replSetInitiate: {
            _id: 'lab05hw-rs', members: [{ _id: 0, host: '127.0.0.1:27018' }],
          } });
        }
        const hello = await admin.command({ hello: 1 });
        if (hello.isWritablePrimary) {
          console.info('Homework replica set ready on 127.0.0.1:27018');
          return;
        }
      } catch (error) {
        if (attempt === 29) throw error;
      } finally {
        await client.close();
      }
      await delay(500);
    }
    throw new Error('Local replica set did not start');
  } catch {
    stop();
    console.error('Local replica set startup failed. Check mongod output and port 27018.');
    process.exitCode = 1;
  }
}

start().catch(() => {
  console.error('Install MongoDB Server or set MONGOD_PATH');
  process.exitCode = 1;
});

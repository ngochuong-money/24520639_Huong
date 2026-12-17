import { config } from 'dotenv';
import { spawn } from 'node:child_process';
config({ path: '.local/test.env' });
const command = process.platform === 'win32' ? process.env.ComSpec || 'cmd.exe' : 'sh';
const argumentsList = process.platform === 'win32'
  ? ['/d', '/s', '/c', 'npx.cmd vitest run --config vitest.integration.config.ts']
  : ['-c', 'npx vitest run --config vitest.integration.config.ts'];
const child = spawn(command, argumentsList, { stdio: 'inherit', env: process.env, windowsHide: true });
child.once('exit', code => { process.exitCode = code ?? 1; });

import { readFileSync, writeFileSync } from 'node:fs';
import { resolveSrv, resolveTxt } from 'node:dns/promises';
import { parse } from 'dotenv';
import { validateProductionMongoUri } from '../config/database.js';

const file = new URL('../.env.production', import.meta.url);
const env = parse(readFileSync(file));
try {
  if (env.MONGODB_URI?.startsWith('mongodb+srv://')) {
    const uri = new URL(env.MONGODB_URI);
    const host = uri.hostname.toLowerCase();
    if (!/^[a-z0-9-]+\.[a-z0-9-]+\.mongodb\.net$/.test(host)) throw new Error('Expected an Atlas cluster hostname.');
    const suffix = host.slice(host.indexOf('.'));
    const records = await resolveSrv('_mongodb._tcp.' + host);
    if (!records.length || records.some(record => !/^[a-z0-9.-]+$/i.test(record.name) || !record.name.toLowerCase().endsWith(suffix) || !Number.isInteger(record.port) || record.port < 1 || record.port > 65535)) {
      throw new Error('Atlas SRV targets failed hostname validation.');
    }
    const txt = await resolveTxt(host);
    for (const pieces of txt) for (const [key, value] of new URLSearchParams(pieces.join(''))) {
      if (!['authSource', 'replicaSet', 'loadBalanced'].includes(key)) throw new Error('Unexpected Atlas TXT option.');
      if (!uri.searchParams.has(key)) uri.searchParams.set(key, value);
    }
    uri.searchParams.set('tls', 'true');
    if (!uri.searchParams.has('authSource')) uri.searchParams.set('authSource', 'admin');
    uri.searchParams.delete('srvMaxHosts'); uri.searchParams.delete('srvServiceName');
    const credentials = uri.username ? uri.username + (uri.password ? ':' + uri.password : '') + '@' : '';
    env.MONGODB_URI = 'mongodb://' + credentials + records.map(record => record.name + ':' + record.port).join(',') + uri.pathname + '?' + uri.searchParams.toString();
  }
  validateProductionMongoUri(env.MONGODB_URI || '');
  writeFileSync(file, Object.entries(env).map(([key, value]) => key + '=' + JSON.stringify(value)).join('\n') + '\n');
  console.info('Ignored production environment now uses validated explicit Atlas hosts and TLS.');
} catch (error) {
  console.error('Atlas configuration did not complete (' + (error.code || 'VALIDATION') + '). Check the cluster hostname, DNS and connection options locally.');
  process.exitCode = 1;
}

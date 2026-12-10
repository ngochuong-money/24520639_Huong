import test from 'node:test';
import assert from 'node:assert/strict';
import { validateProductionMongoUri } from '../config/database.js';
test('production rejects the affected SRV and timeoutMS paths while requiring TLS', () => {
  assert.throws(() => validateProductionMongoUri('mongodb+srv://cluster.example.mongodb.net/db'), /explicit-host/);
  assert.throws(() => validateProductionMongoUri('mongodb://node.example.mongodb.net/db?tls=true&%74imeoutMS=10'), /timeoutMS/);
  assert.throws(() => validateProductionMongoUri('mongodb://node.example.mongodb.net/db'), /TLS/);
  assert.doesNotThrow(() => validateProductionMongoUri('mongodb://node1.example.mongodb.net:27017,node2.example.mongodb.net:27017/db?tls=true&replicaSet=test'));
});

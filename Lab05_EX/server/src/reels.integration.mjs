import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import mongoose from 'mongoose'
import request from 'supertest'
import { createApp } from './app.js'
import { isSafeTestDatabase } from '../tests/api/testDatabase.js'

dotenv.config({
  path: fileURLToPath(new URL('../.env.test', import.meta.url)),
})

const uri = process.env.MONGODB_TEST_URI

if (!uri) {
  throw new Error('Set MONGODB_TEST_URI in server/.env.test')
}

const uriWithoutQuery = uri.split('?')[0]
const databaseName = decodeURIComponent(uriWithoutQuery.slice(uriWithoutQuery.lastIndexOf('/') + 1))
if (!isSafeTestDatabase(databaseName)) {
  throw new Error('MONGODB_TEST_URI must explicitly name a database ending in _test')
}

const app = createApp()
const createdIds = []

before(async () => {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 })
})

after(async () => {
  try {
    if (createdIds.length) {
      await mongoose.connection.collection('reels').deleteMany({
        _id: { $in: createdIds },
      })
    }
  } finally {
    await mongoose.disconnect()
  }
})

test('rejects invalid IDs and returns 404 for missing reels', async () => {
  const invalid = await request(app)
    .patch('/api/v2/reels/not-an-id/endorse')

  assert.equal(invalid.status, 400)

  const missingId = new mongoose.Types.ObjectId()
  const missing = await request(app)
    .patch(`/api/v2/reels/${missingId}/endorse`)

  assert.equal(missing.status, 404)
})

test('persists exactly N increments from concurrent requests', async () => {
  const _id = new mongoose.Types.ObjectId()
  createdIds.push(_id)

  await mongoose.connection.collection('reels').insertOne({
    _id,
    title: 'Concurrent counter test',
    player: 'Demo',
    description: 'Temporary integration test record.',
    videoUrl: '/videos/demo-01.mp4',
    endorsements: 4,
  })

  const count = 20
  const responses = await Promise.all(
    Array.from({ length: count }, () =>
      request(app).patch(`/api/v2/reels/${_id}/endorse`),
    ),
  )

  for (const response of responses) {
    assert.equal(response.status, 200)
  }

  const stored = await mongoose.connection
    .collection('reels')
    .findOne({ _id })

  assert.equal(stored.endorsements, 4 + count)

  const list = await request(app).get('/api/v2/reels')

  assert.equal(list.status, 200)

  const persisted = list.body.data.find((reel) => reel._id === _id.toString())

  assert.equal(persisted.endorsements, 4 + count)
})

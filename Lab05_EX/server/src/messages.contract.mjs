import assert from 'node:assert/strict'
import { test } from 'node:test'
import express from 'express'
import request from 'supertest'
import { createMessagesRouter } from './routes/messages.js'

function setup() {
  const saved = []

  const model = {
    async create(fields) {
      const document = {
        ...fields,
        _id: 'message-1',
        createdAt: new Date('2026-11-29T10:00:00.000Z'),
        updatedAt: new Date('2026-11-29T10:00:00.000Z'),
      }

      saved.push(document)
      return document
    },

    find(filter) {
      return {
        sort() {
          return {
            lean() {
              return {
                async exec() {
                  return saved.filter(
                    (message) => message.roomId === filter.roomId,
                  )
                },
              }
            },
          }
        },
      }
    },
  }

  async function verifyToken(token) {
    if (token !== 'valid-token') throw new Error('Invalid token')

    return { uid: 'trusted-user', name: 'Verified user' }
  }

  const app = express()
  app.use(express.json())
  app.use('/api/v2/rooms', createMessagesRouter({ model, verifyToken }))

  return { app, saved }
}

test('rejects missing and invalid tokens', async () => {
  const { app } = setup()

  const missing = await request(app).get('/api/v2/rooms/nasa/messages')
  assert.equal(missing.status, 401)

  const invalid = await request(app)
    .get('/api/v2/rooms/nasa/messages')
    .set('Authorization', 'Bearer invalid')

  assert.equal(invalid.status, 401)
})

test('validates payload and rejects client identity fields', async () => {
  const { app, saved } = setup()

  for (const body of [
    {},
    { text: '   ' },
    { text: 'x'.repeat(2001) },
    { text: 'Hello', senderUid: 'forged-user', role: 'admin' },
  ]) {
    const response = await request(app)
      .post('/api/v2/rooms/nasa/messages')
      .set('Authorization', 'Bearer valid-token')
      .send(body)

    assert.equal(response.status, 400)
  }

  assert.equal(saved.length, 0)
})

test('uses verified identity and isolates room history', async () => {
  const { app, saved } = setup()

  const sent = await request(app)
    .post('/api/v2/rooms/nasa/messages')
    .set('Authorization', 'Bearer valid-token')
    .send({ text: ' Hello ' })

  assert.equal(sent.status, 201)
  assert.equal(sent.body.data.text, 'Hello')
  assert.equal(sent.body.data.senderUid, 'trusted-user')
  assert.equal(sent.body.data.role, 'member')
  assert.equal(saved.length, 1)

  const otherRoom = await request(app)
    .get('/api/v2/rooms/notNasa/messages')
    .set('Authorization', 'Bearer valid-token')

  assert.equal(otherRoom.status, 200)
  assert.equal(otherRoom.body.data.length, 0)

  const unknown = await request(app)
    .get('/api/v2/rooms/unknown/messages')
    .set('Authorization', 'Bearer valid-token')

  assert.equal(unknown.status, 404)
})

import express from 'express'
import request from 'supertest'
import { describe, expect, it, vi } from 'vitest'
import { createRequireAuth } from './requireAuth.js'

function setup(verifyToken) {
  const app = express()
  app.get('/identity', createRequireAuth(verifyToken), (req, res) => res.json(req.identity))
  return app
}

describe('verified Firebase identity', () => {
  it.each(['', 'Basic token', 'Bearer', 'Bearer a b'])('rejects malformed authorization: %s', async header => {
    const verify = vi.fn()
    const result = await request(setup(verify)).get('/identity').set('Authorization', header)
    expect(result.status).toBe(401)
    expect(verify).not.toHaveBeenCalled()
  })

  it('takes only verified identity and assigns member regardless of custom role claims', async () => {
    const verify = vi.fn().mockResolvedValue({ uid: 'trusted', name: '  Demo user  ', role: 'admin' })
    const result = await request(setup(verify)).get('/identity').set('Authorization', 'Bearer valid')
    expect(result.status).toBe(200)
    expect(result.body).toEqual({ uid: 'trusted', name: 'Demo user', role: 'member' })
    expect(verify).toHaveBeenCalledWith('valid')
  })

  it('uses the documented fallback name and rejects missing identities', async () => {
    const verify = vi.fn().mockResolvedValueOnce({ uid: 'trusted' }).mockResolvedValueOnce({ name: 'Missing uid' })
    const app = setup(verify)
    const valid = await request(app).get('/identity').set('Authorization', 'Bearer valid')
    expect(valid.body.name).toBe('Community member')
    const invalid = await request(app).get('/identity').set('Authorization', 'Bearer invalid')
    expect(invalid.status).toBe(401)
  })

  it('does not expose verification failure details', async () => {
    const verify = vi.fn().mockRejectedValue(new Error('Private credential details'))
    const result = await request(setup(verify)).get('/identity').set('Authorization', 'Bearer revoked')
    expect(result.status).toBe(401)
    expect(result.body.error.code).toBe('INVALID_TOKEN')
    expect(JSON.stringify(result.body)).not.toContain('Private credential')
  })
})

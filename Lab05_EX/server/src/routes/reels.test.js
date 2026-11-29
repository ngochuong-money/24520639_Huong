import request from 'supertest'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp } from '../app.js'
import { Reel } from '../models/Reel.js'

const id = '650000000000000000000001'
const reel = { _id: id, title: 'Demo', player: 'Demo creator', description: 'Demo footage', videoUrl: '/videos/demo-01.mp4', endorsements: 4 }
afterEach(() => vi.restoreAllMocks())
const query = (value) => ({ lean: () => ({ exec: async () => value }) })

describe('persisted reels API', () => {
  it('returns persisted reels in ID order', async () => {
    const sort = vi.fn().mockReturnValue(query([reel]))
    vi.spyOn(Reel, 'find').mockReturnValue({ sort })
    const result = await request(createApp()).get('/api/v2/reels')
    expect(result.status).toBe(200)
    expect(result.body).toEqual({ data: [reel] })
    expect(sort).toHaveBeenCalledWith({ _id: 1 })
  })

  it('increments only through MongoDB $inc and returns the updated reel', async () => {
    const update = vi.spyOn(Reel, 'findByIdAndUpdate').mockReturnValue(query({ ...reel, endorsements: 5 }))
    const result = await request(createApp()).patch(`/api/v2/reels/${id}/endorse`)
    expect(result.status).toBe(200)
    expect(result.body.data.endorsements).toBe(5)
    expect(update).toHaveBeenCalledWith(id, { $inc: { endorsements: 1 } }, { new: true, runValidators: true })
  })

  it('rejects malformed IDs without touching MongoDB', async () => {
    const update = vi.spyOn(Reel, 'findByIdAndUpdate')
    const result = await request(createApp()).patch('/api/v2/reels/not-an-id/endorse')
    expect(result.status).toBe(400)
    expect(result.body.error.code).toBe('INVALID_ID')
    expect(update).not.toHaveBeenCalled()
  })

  it.each([{ endorsements: 100 }, [], { title: 'Changed' }])('rejects an unexpected body: %j', async (body) => {
    const update = vi.spyOn(Reel, 'findByIdAndUpdate')
    const result = await request(createApp()).patch(`/api/v2/reels/${id}/endorse`).send(body)
    expect(result.status).toBe(400)
    expect(result.body.error.code).toBe('UNEXPECTED_BODY')
    expect(update).not.toHaveBeenCalled()
  })

  it('reports a missing document as 404', async () => {
    vi.spyOn(Reel, 'findByIdAndUpdate').mockReturnValue(query(null))
    const result = await request(createApp()).patch(`/api/v2/reels/${id}/endorse`)
    expect(result.status).toBe(404)
    expect(result.body.error.code).toBe('REEL_NOT_FOUND')
  })

  it('rejects an unparsed text body before incrementing', async () => {
    const update = vi.spyOn(Reel, 'findByIdAndUpdate').mockReturnValue(query(reel))
    const result = await request(createApp()).patch(`/api/v2/reels/${id}/endorse`).type('text').send('unexpected')
    expect(result.status).toBe(400)
    expect(update).not.toHaveBeenCalled()
  })

  it('does not expose database errors or stack traces', async () => {
    vi.spyOn(Reel, 'findByIdAndUpdate').mockImplementation(() => { throw new Error('private database details') })
    const result = await request(createApp()).patch(`/api/v2/reels/${id}/endorse`)
    expect(result.status).toBe(500)
    expect(result.body).toEqual({ error: { code: 'ENDORSE_FAILED', message: 'Unable to endorse this reel.' } })
  })
})

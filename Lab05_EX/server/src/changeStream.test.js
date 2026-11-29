import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { startMessageStream } from './changeStream.js'

const mocks = vi.hoisted(() => ({ createCollection: vi.fn(), watch: vi.fn() }))
vi.mock('./models/Message.js', async (importOriginal) => ({
  ...await importOriginal(),
  Message: { createCollection: mocks.createCollection, collection: { watch: mocks.watch } },
}))
vi.mock('node:timers/promises', () => ({ setTimeout: vi.fn().mockResolvedValue(undefined) }))

function makeStream() {
  let resume
  let closed = false
  return {
    tryNext: vi.fn().mockResolvedValue(null),
    close: vi.fn(async () => { closed = true; resume?.({ done: true }) }),
    insert(change) { resume({ done: false, value: change }) },
    finish() { resume({ done: true }) },
    [Symbol.asyncIterator]() {
      return { next: () => closed ? Promise.resolve({ done: true }) : new Promise(resolve => { resume = resolve }) }
    },
  }
}
const document = { _id: 'document-id', roomId: 'nasa', text: 'Hello', senderUid: 'u1', senderName: 'Demo', role: 'member', createdAt: new Date('2026-11-29T10:00:00Z'), updatedAt: new Date('2026-11-29T10:00:00Z') }
const change = { _id: { _data: 'resume-token' }, operationType: 'insert', fullDocument: document }
let running
beforeEach(() => { vi.clearAllMocks(); mocks.createCollection.mockResolvedValue(undefined); running = undefined })
afterEach(async () => { await running?.close() })

describe('message Change Stream lifecycle', () => {
  it('opens the insert cursor before returning and publishes serialized document IDs', async () => {
    const stream = makeStream()
    mocks.watch.mockReturnValue(stream)
    const pusher = { trigger: vi.fn().mockResolvedValue(undefined) }
    const onFatal = vi.fn()
    running = await startMessageStream({ pusher, onFatal })
    expect(mocks.createCollection).toHaveBeenCalledOnce()
    expect(mocks.watch).toHaveBeenCalledWith([{ $match: { operationType: 'insert' } }], { maxAwaitTimeMS: 1000 })
    expect(stream.tryNext).toHaveBeenCalledOnce()
    stream.insert(change)
    await vi.waitFor(() => expect(pusher.trigger).toHaveBeenCalledOnce())
    expect(pusher.trigger).toHaveBeenCalledWith('room-nasa', 'chat-message', expect.objectContaining({ _id: 'document-id', createdAt: '2026-11-29T10:00:00.000Z' }))
    await running.close()
    running = undefined
    expect(onFatal).not.toHaveBeenCalled()
  })

  it('retries a publish up to three attempts with the same message ID', async () => {
    const stream = makeStream()
    mocks.watch.mockReturnValue(stream)
    const pusher = { trigger: vi.fn().mockRejectedValueOnce(new Error('Network')).mockRejectedValueOnce(new Error('Network')).mockResolvedValue(undefined) }
    const onFatal = vi.fn()
    running = await startMessageStream({ pusher, onFatal })
    stream.insert(change)
    await vi.waitFor(() => expect(pusher.trigger).toHaveBeenCalledTimes(3))
    expect(pusher.trigger.mock.calls.map(([, , message]) => message._id)).toEqual(['document-id', 'document-id', 'document-id'])
    expect(onFatal).not.toHaveBeenCalled()
  })

  it('reports terminal publish failure after exactly three attempts', async () => {
    const stream = makeStream()
    mocks.watch.mockReturnValue(stream)
    const pusher = { trigger: vi.fn().mockRejectedValue(new Error('Network')) }
    const onFatal = vi.fn()
    running = await startMessageStream({ pusher, onFatal })
    stream.insert(change)
    await vi.waitFor(() => expect(onFatal).toHaveBeenCalledOnce())
    expect(pusher.trigger).toHaveBeenCalledTimes(3)
  })

  it('reports an unexpectedly closed stream', async () => {
    const stream = makeStream()
    mocks.watch.mockReturnValue(stream)
    const onFatal = vi.fn()
    running = await startMessageStream({ pusher: { trigger: vi.fn() }, onFatal })
    stream.finish()
    await vi.waitFor(() => expect(onFatal).toHaveBeenCalledOnce())
  })

  it('closes the cursor if startup fails before the HTTP listener can start', async () => {
    const stream = makeStream()
    stream.tryNext.mockRejectedValue(new Error('Unsupported topology'))
    mocks.watch.mockReturnValue(stream)
    await expect(startMessageStream({ pusher: { trigger: vi.fn() }, onFatal: vi.fn() })).rejects.toThrow('Unsupported topology')
    expect(stream.close).toHaveBeenCalledOnce()
  })
})

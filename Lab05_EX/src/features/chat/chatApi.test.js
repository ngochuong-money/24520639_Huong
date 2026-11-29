import { afterEach, describe, expect, it, vi } from 'vitest'
import { getMessages, postMessage } from './chatApi.js'

const message = { _id: 'm1', roomId: 'nasa', text: 'Hello', senderUid: 'u1', senderName: 'Demo', role: 'member', createdAt: '2026-11-29T10:00:00.000Z' }
const user = { getIdToken: vi.fn().mockResolvedValue('test-id-token') }
afterEach(() => vi.unstubAllGlobals())

describe('chat API contract', () => {
  it('explains an empty proxy error without retrying the message', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 502,
      json: async () => { throw new SyntaxError('Unexpected end of JSON input') },
    })
    vi.stubGlobal('fetch', fetchMock)
    await expect(postMessage('nasa', user, new AbortController().signal, 'Hello'))
      .rejects.toThrow('Chat service is unavailable (HTTP 502).')
    expect(fetchMock).toHaveBeenCalledOnce()
  })

  it('rejects empty successful responses without exposing a JSON parser error', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, status: 200, json: async () => { throw new SyntaxError('Unexpected end of JSON input') } }))
    await expect(getMessages('nasa', user, new AbortController().signal)).rejects.toThrow('Invalid chat response.')
  })
  it('rejects invalid text/rooms before requesting a token or sending a POST', () => {
    const fetchMock = vi.fn()
    const getIdToken = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    for (const [room, text] of [['unknown', 'Hello'], ['nasa', ' '], ['nasa', 'x'.repeat(2001)]]) {
      expect(() => postMessage(room, { getIdToken }, new AbortController().signal, text)).toThrow()
    }
    expect(getIdToken).not.toHaveBeenCalled()
    expect(fetchMock).not.toHaveBeenCalled()
  })
  it('sends only text with a verified identity token and validates the response', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: true, json: async () => ({ data: message }) })
    vi.stubGlobal('fetch', fetchMock)
    const signal = new AbortController().signal
    expect(await postMessage('nasa', user, signal, 'Hello')).toEqual(message)
    const [url, options] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/v2/rooms/nasa/messages')
    expect(options.method).toBe('POST')
    expect(options.signal).toBe(signal)
    expect(options.headers.Authorization).toBe('Bearer test-id-token')
    expect(JSON.parse(options.body)).toEqual({ text: 'Hello' })
  })

  it('does not send a request when aborted during token retrieval', async () => {
    let finishToken
    const waitingUser = { getIdToken: () => new Promise(resolve => { finishToken = resolve }) }
    const fetchMock = vi.fn()
    vi.stubGlobal('fetch', fetchMock)
    const controller = new AbortController()
    const pending = getMessages('nasa', waitingUser, controller.signal)
    const rejection = expect(pending).rejects.toHaveProperty('name', 'AbortError')
    controller.abort()
    finishToken('token')
    await rejection
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('rejects history from a different room', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ data: [{ ...message, roomId: 'notNasa' }] }) }))
    await expect(getMessages('nasa', user, new AbortController().signal)).rejects.toThrow('Invalid history response.')
  })

  it('reports missing backend routes without retrying the POST', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ ok: false, status: 404, json: async () => ({ error: { message: 'Route not found.' } }) })
    vi.stubGlobal('fetch', fetchMock)
    await expect(postMessage('nasa', user, new AbortController().signal, 'Hello')).rejects.toThrow('Route not found.')
    expect(fetchMock).toHaveBeenCalledOnce()
  })
})

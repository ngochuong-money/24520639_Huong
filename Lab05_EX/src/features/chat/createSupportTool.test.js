import { describe, expect, it, vi } from 'vitest'
import { createSupportTool } from './createSupportTool.js'

function setup(approved) {
  const user = { uid: 'user-1' }
  const onMessage = vi.fn()
  const send = vi.fn().mockResolvedValue({ _id: 'message-1' })
  const requestConsent = vi.fn().mockResolvedValue(approved)
  const controller = new AbortController()
  const session = { user, roomId: 'nasa', onMessage }

  const tool = createSupportTool({
    getSession: () => session,
    requestConsent,
    signal: controller.signal,
    send,
  })

  const client = {
    requestUserInteraction: vi.fn(async (callback) => callback()),
  }

  return { tool, client, send, requestConsent, controller, onMessage, session }
}

describe('sendSupportMessage', () => {
  it('does not accept a client return value in place of the consent callback', async () => {
    const { tool, send, requestConsent } = setup(true)
    await expect(tool.execute({ roomId: 'nasa', message: 'Hello' }, {
      requestUserInteraction: vi.fn().mockResolvedValue(true),
    })).rejects.toThrow('cancelled')
    expect(requestConsent).not.toHaveBeenCalled()
    expect(send).not.toHaveBeenCalled()
  })

  it('requires a boolean approval rather than an arbitrary truthy value', async () => {
    const { tool, client, send } = setup('yes')
    await expect(tool.execute({ roomId: 'nasa', message: 'Hello' }, client)).rejects.toThrow('cancelled')
    expect(send).not.toHaveBeenCalled()
  })

  it('rechecks the original user identity after approval', async () => {
    const { tool, client, send, requestConsent, session } = setup(true)
    requestConsent.mockImplementation(async () => { session.user = { uid: 'another-user' }; return true })
    await expect(tool.execute({ roomId: 'nasa', message: 'Hello' }, client)).rejects.toThrow('authentication session changed')
    expect(send).not.toHaveBeenCalled()
  })

  it('cannot change the approved room by mutating the original input', async () => {
    const { tool, client, send, requestConsent, session } = setup(true)
    const input = { roomId: 'nasa', message: 'Hello' }
    requestConsent.mockImplementation(async () => { input.roomId = 'notNasa'; session.roomId = 'notNasa'; return true })
    await expect(tool.execute(input, client)).rejects.toThrow('active room changed')
    expect(send).not.toHaveBeenCalled()
  })

  it('aborts an opened consent request if the interaction API subsequently fails', async () => {
    const { tool, send, requestConsent } = setup(true)
    let consentSignal
    requestConsent.mockImplementation(({ signal }) => {
      consentSignal = signal
      return new Promise(resolve => signal.addEventListener('abort', () => resolve(false), { once: true }))
    })
    const client = { requestUserInteraction: async callback => { void callback(); throw new Error('Interaction failed') } }
    await expect(tool.execute({ roomId: 'nasa', message: 'Hello' }, client)).rejects.toThrow('Interaction failed')
    expect(consentSignal.aborted).toBe(true)
    expect(send).not.toHaveBeenCalled()
  })

  it('rejects concurrent invocations and sends just once after approval', async () => {
    const { tool, client, send, requestConsent } = setup(true)
    let approve
    requestConsent.mockImplementation(() => new Promise(resolve => { approve = resolve }))
    const first = tool.execute({ roomId: 'nasa', message: 'Hello' }, client)
    await expect(tool.execute({ roomId: 'nasa', message: 'Again' }, client)).rejects.toThrow('already pending')
    approve(true)
    await first
    expect(send).toHaveBeenCalledOnce()
  })

  it('does not send when the caller cancels a pending execution', async () => {
    const { tool, client, send, requestConsent } = setup(true)
    const caller = new AbortController()
    client.signal = caller.signal
    requestConsent.mockImplementation(({ signal }) => new Promise(resolve => {
      signal.addEventListener('abort', () => resolve(false), { once: true })
    }))
    const execution = tool.execute({ roomId: 'nasa', message: 'Hello' }, client)
    caller.abort()
    await expect(execution).rejects.toThrow('cancelled')
    expect(send).not.toHaveBeenCalled()
  })

  it.each([
    { roomId: 'nasa', message: 'Hello', role: 'admin' },
    { roomId: 'unknown', message: 'Hello' },
    { roomId: 'nasa', message: ' ' },
    { roomId: 'nasa', message: 'x'.repeat(2001) },
  ])('rejects malformed inputs before consent: %j', async input => {
    const { tool, client, send, requestConsent } = setup(true)
    await expect(tool.execute(input, client)).rejects.toThrow()
    expect(send).not.toHaveBeenCalled()
    expect(requestConsent).not.toHaveBeenCalled()
  })
  it('sends once only after explicit approval', async () => {
    const { tool, client, send, requestConsent, onMessage } = setup(true)

    const result = await tool.execute(
      { roomId: 'nasa', message: ' Hello ' },
      client,
    )

    expect(client.requestUserInteraction).toHaveBeenCalledOnce()
    expect(requestConsent).toHaveBeenCalledOnce()
    expect(send).toHaveBeenCalledOnce()
    expect(send.mock.calls[0][3]).toBe('Hello')
    expect(onMessage).toHaveBeenCalledOnce()
    expect(result.status).toBe('sent')
  })

  it('does not send when consent is denied', async () => {
    const { tool, client, send } = setup(false)

    await expect(
      tool.execute({ roomId: 'nasa', message: 'Hello' }, client),
    ).rejects.toThrow('cancelled')

    expect(send).not.toHaveBeenCalled()
  })

  it('fails closed when the interaction API is missing', async () => {
    const { tool, send, requestConsent } = setup(true)

    await expect(
      tool.execute({ roomId: 'nasa', message: 'Hello' }, {}),
    ).rejects.toThrow('interaction API')

    expect(send).not.toHaveBeenCalled()
    expect(requestConsent).not.toHaveBeenCalled()
  })

  it('does not send when interaction fails', async () => {
    const { tool, send } = setup(true)

    const client = {
      requestUserInteraction: vi.fn().mockRejectedValue(new Error('Unavailable')),
    }

    await expect(
      tool.execute({ roomId: 'nasa', message: 'Hello' }, client),
    ).rejects.toThrow('Unavailable')

    expect(send).not.toHaveBeenCalled()
  })

  it('rejects another room before opening consent', async () => {
    const { tool, client, send, requestConsent } = setup(true)

    await expect(
      tool.execute({ roomId: 'notNasa', message: 'Hello' }, client),
    ).rejects.toThrow('Select the requested room')

    expect(requestConsent).not.toHaveBeenCalled()
    expect(send).not.toHaveBeenCalled()
  })

  it('does not send after lifecycle cancellation', async () => {
    const { tool, client, controller, requestConsent, send } = setup(true)

    requestConsent.mockImplementation(async () => {
      controller.abort()
      return true
    })

    await expect(
      tool.execute({ roomId: 'nasa', message: 'Hello' }, client),
    ).rejects.toThrow('cancelled')

    expect(send).not.toHaveBeenCalled()
  })
})

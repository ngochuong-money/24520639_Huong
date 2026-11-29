import { postMessage } from './chatApi.js'
import { validateMessage } from './validateMessage.js'

export function createSupportTool({
  getSession,
  requestConsent,
  signal,
  send = postMessage,
}) {
  let busy = false

  function assertActive(expectedUser) {
    if (signal.aborted) {
      throw new Error('This messaging tool is no longer active.')
    }

    const session = getSession()

    if (!session.user || (expectedUser && session.user !== expectedUser)) {
      throw new Error('Your authentication session changed. Please try again.')
    }

    return session
  }

  return {
    name: 'sendSupportMessage',
    description:
      'Propose a public message in the active discussion room for explicit user approval.',
    inputSchema: {
      type: 'object',
      properties: {
        roomId: {
          type: 'string',
          enum: ['nasa', 'esports-tribunal', 'notNasa'],
        },
        message: {
          type: 'string',
          minLength: 1,
          maxLength: 2000,
        },
      },
      required: ['roomId', 'message'],
      additionalProperties: false,
    },
    annotations: {
      readOnlyHint: false,
      untrustedContentHint: true,
    },

    async execute(input, client) {
      if (busy) {
        throw new Error('Another message approval is already pending.')
      }

      if (
        !input ||
        typeof input !== 'object' ||
        Array.isArray(input) ||
        Object.keys(input).length !== 2 ||
        !Object.hasOwn(input, 'roomId') ||
        !Object.hasOwn(input, 'message')
      ) {
        throw new Error('Provide only roomId and message.')
      }

      const roomId = input.roomId
      const text = validateMessage(roomId, input.message)
      const session = assertActive()
      const expectedUser = session.user

      if (roomId !== session.roomId) {
        throw new Error('Select the requested room in Chat before using this tool.')
      }

      if (typeof client?.requestUserInteraction !== 'function') {
        throw new Error(
          'This browser does not provide the interaction API required by this lab. Use the manual chat composer.',
        )
      }

      const invocation = new AbortController()

      function abortInvocation() {
        invocation.abort()
      }

      signal.addEventListener('abort', abortInvocation, { once: true })
      client.signal?.addEventListener('abort', abortInvocation, { once: true })

      if (signal.aborted || client.signal?.aborted) {
        invocation.abort()
      }

      busy = true

      try {
        // An approval must come from our dialog, not just a client return value.
        let explicitlyApproved = false
        let consentRequested = false

        await client.requestUserInteraction(async () => {
          if (invocation.signal.aborted || consentRequested) return false
          consentRequested = true

          explicitlyApproved = (await requestConsent({
            roomId,
            message: text,
            signal: invocation.signal,
          })) === true

          return explicitlyApproved
        })

        if (!explicitlyApproved || invocation.signal.aborted) {
          throw new Error('Message cancelled. Nothing was sent.')
        }

        const current = assertActive(expectedUser)

        if (current.roomId !== roomId) {
          throw new Error('The active room changed. Nothing was sent.')
        }

        const message = await send(
          roomId,
          current.user,
          invocation.signal,
          text,
        )

        if (!invocation.signal.aborted) {
          getSession().onMessage(message)
        }

        return { status: 'sent', message }
      } finally {
        invocation.abort()
        signal.removeEventListener('abort', abortInvocation)
        client.signal?.removeEventListener('abort', abortInvocation)
        busy = false
      }
    },
  }
}

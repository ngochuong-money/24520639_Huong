import { setTimeout as delay } from 'node:timers/promises'
import { Message, serializeMessage } from './models/Message.js'

export async function startMessageStream({ pusher, onFatal }) {
  await Message.createCollection()

  // Native driver collection from the existing Mongoose connection.
  const stream = Message.collection.watch(
    [{ $match: { operationType: 'insert' } }],
    { maxAwaitTimeMS: 1000 },
  )

  const controller = new AbortController()
  let task

  async function publish(change) {
    const document = change.fullDocument

    if (!document) {
      throw new Error('Insert event is missing its document.')
    }

    const message = serializeMessage(document)

    for (let attempt = 1; attempt <= 3; attempt += 1) {
      try {
        await pusher.trigger(
          `room-${message.roomId}`,
          'chat-message',
          message,
        )
        return
      } catch {
        if (controller.signal.aborted) return

        if (attempt === 3) {
          throw new Error('Unable to publish the message event.')
        }

        await delay(1000, undefined, { signal: controller.signal })
      }
    }
  }

  try {
    // Opens the cursor before the HTTP server accepts message writes.
    const firstChange = await stream.tryNext()

    if (firstChange) {
      await publish(firstChange)
    }
  } catch (error) {
    await stream.close()
    throw error
  }

  task = (async () => {
    try {
      for await (const change of stream) {
        if (controller.signal.aborted) break
        await publish(change)
      }

      if (!controller.signal.aborted) {
        throw new Error('Message stream closed unexpectedly.')
      }
    } catch {
      if (!controller.signal.aborted) {
        // onFatal schedules shutdown; it must not await this task.
        onFatal()
      }
    }
  })()

  return {
    async close() {
      controller.abort()
      await stream.close()
      await task
    },
  }
}

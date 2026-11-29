import { Router } from 'express'
import {
  Message,
  ROOM_IDS,
  serializeMessage,
} from '../models/Message.js'
import { createRequireAuth } from '../middleware/requireAuth.js'

export function createMessagesRouter({
  model = Message,
  verifyToken,
} = {}) {
  const router = Router()

  router.use(createRequireAuth(verifyToken))

  router.param('roomId', (req, res, next, roomId) => {
    if (!ROOM_IDS.includes(roomId)) {
      return res.status(404).json({
        error: {
          code: 'ROOM_NOT_FOUND',
          message: 'Discussion room not found.',
        },
      })
    }

    return next()
  })

  router.get('/:roomId/messages', async (req, res) => {
    try {
      const messages = await model
        .find({ roomId: req.params.roomId })
        .sort({ createdAt: 1, _id: 1 })
        .lean()
        .exec()

      return res.json({ data: messages.map(serializeMessage) })
    } catch {
      return res.status(500).json({
        error: {
          code: 'HISTORY_FAILED',
          message: 'Unable to load message history.',
        },
      })
    }
  })

  router.post('/:roomId/messages', async (req, res) => {
    const body = req.body

    if (
      !body ||
      typeof body !== 'object' ||
      Array.isArray(body) ||
      Object.keys(body).length !== 1 ||
      typeof body.text !== 'string' ||
      !body.text.trim() ||
      body.text.length > 2000
    ) {
      return res.status(400).json({
        error: {
          code: 'INVALID_MESSAGE',
          message: 'Send only a non-empty text field of up to 2000 characters.',
        },
      })
    }

    try {
      const document = await model.create({
        roomId: req.params.roomId,
        text: body.text.trim(),
        senderUid: req.identity.uid,
        senderName: req.identity.name,
        role: req.identity.role,
      })

      // The Change Stream is the only broadcaster.
      return res.status(201).json({
        data: serializeMessage(document),
      })
    } catch {
      return res.status(500).json({
        error: {
          code: 'MESSAGE_SAVE_FAILED',
          message: 'Unable to save your message.',
        },
      })
    }
  })

  return router
}

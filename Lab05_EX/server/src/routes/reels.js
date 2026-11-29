import { Router } from 'express'
import mongoose from 'mongoose'
import { Reel } from '../models/Reel.js'

export const reelsRouter = Router()

function sendError(res, status, code, message) {
  return res.status(status).json({
    error: { code, message },
  })
}

reelsRouter.get('/', async (req, res) => {
  try {
    const reels = await Reel.find().sort({ _id: 1 }).lean().exec()

    return res.json({ data: reels })
  } catch {
    return sendError(
      res,
      500,
      'REELS_READ_FAILED',
      'Unable to load reels.',
    )
  }
})

reelsRouter.patch('/:id/endorse', async (req, res) => {
  const { id } = req.params

  if (!mongoose.isObjectIdOrHexString(id)) {
    return sendError(res, 400, 'INVALID_ID', 'Invalid reel ID.')
  }

  // The client cannot choose the increment amount or modify other fields.
  const unparsedBody = req.body === undefined && (
    Number(req.get('content-length') || 0) > 0 || req.get('transfer-encoding') !== undefined
  )
  if (
    unparsedBody || (req.body !== undefined &&
    (req.body === null ||
      typeof req.body !== 'object' ||
      Array.isArray(req.body) ||
      Object.keys(req.body).length > 0))
  ) {
    return sendError(
      res,
      400,
      'UNEXPECTED_BODY',
      'This endpoint does not accept a request body.',
    )
  }

  try {
    const updated = await Reel.findByIdAndUpdate(
      id,
      { $inc: { endorsements: 1 } },
      { new: true, runValidators: true },
    )
      .lean()
      .exec()

    if (!updated) {
      return sendError(res, 404, 'REEL_NOT_FOUND', 'Reel not found.')
    }

    return res.json({ data: updated })
  } catch {
    return sendError(
      res,
      500,
      'ENDORSE_FAILED',
      'Unable to endorse this reel.',
    )
  }
})

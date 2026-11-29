import mongoose from 'mongoose'

export const ROOM_IDS = ['nasa', 'esports-tribunal', 'notNasa']

const messageSchema = new mongoose.Schema(
  {
    roomId: {
      type: String,
      required: true,
      enum: ROOM_IDS,
    },
    text: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2000,
    },
    senderUid: {
      type: String,
      required: true,
      maxlength: 128,
    },
    senderName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    role: {
      type: String,
      required: true,
      enum: ['member'],
      default: 'member',
    },
  },
  { timestamps: true },
)

messageSchema.index({ roomId: 1, createdAt: 1, _id: 1 })

export const Message = mongoose.model('Message', messageSchema)

export function serializeMessage(document) {
  return {
    _id: document._id.toString(),
    roomId: document.roomId,
    text: document.text,
    senderUid: document.senderUid,
    senderName: document.senderName,
    role: document.role,
    createdAt: new Date(document.createdAt).toISOString(),
    updatedAt: new Date(document.updatedAt).toISOString(),
  }
}

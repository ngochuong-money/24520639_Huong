import mongoose from 'mongoose';

import {
  ROOM_IDS,
} from '../constants/rooms.js';

const messageSchema = new mongoose.Schema(
  {
    roomId: {
      type: String,
      enum: ROOM_IDS,
      required: true,
      immutable: true,
    },

    authorId: {
      type: String,
      required: true,
      immutable: true,
      maxlength: 128,
    },

    authorName: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
      immutable: true,
    },

    messageContent: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 1000,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

messageSchema.index({
  roomId: 1,
  createdAt: -1,
  _id: -1,
});

export default mongoose.model(
  'Message',
  messageSchema
);

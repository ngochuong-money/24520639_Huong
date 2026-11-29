import mongoose from 'mongoose'

const reelSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 180,
    },
    player: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1000,
    },
    videoUrl: {
      type: String,
      required: true,
      validate: {
        validator: (value) =>
          /^\/videos\/[a-zA-Z0-9_-]+\.mp4$/.test(value),
        message: 'Use a local MP4 path inside /videos/.',
      },
    },
    endorsements: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isSafeInteger,
        message: 'Endorsements must be a safe integer.',
      },
    },
  },
  { timestamps: true },
)

export const Reel = mongoose.model('Reel', reelSchema)

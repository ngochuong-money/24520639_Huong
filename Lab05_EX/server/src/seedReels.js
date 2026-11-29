import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import mongoose from 'mongoose'
import { Reel } from './models/Reel.js'

dotenv.config({
  path: fileURLToPath(new URL('../.env', import.meta.url)),
})

const reels = [
  {
    _id: '650000000000000000000001',
    title: 'Demo clip — first perspective',
    player: 'Demo creator',
    description: 'Sample footage for testing vertical playback.',
    videoUrl: '/videos/demo-01.mp4',
  },
  {
    _id: '650000000000000000000002',
    title: 'Demo clip — a closer look',
    player: 'Demo creator',
    description: 'Sample footage for testing playback and endorsements.',
    videoUrl: '/videos/demo-02.mp4',
  },
  {
    _id: '650000000000000000000003',
    title: 'Demo clip — another moment',
    player: 'Demo creator',
    description: 'Sample footage for testing scrolling and persistence.',
    videoUrl: '/videos/demo-03.mp4',
  },
]

async function seed() {
  if (!process.env.MONGODB_URI) {
    throw new Error('Set MONGODB_URI in server/.env')
  }

  try {
    await mongoose.connect(process.env.MONGODB_URI)

    for (const reel of reels) {
      const { _id, ...fields } = reel

      await Reel.updateOne(
        { _id },
        {
          $set: fields,
          $setOnInsert: { endorsements: 0 },
        },
        { upsert: true, runValidators: true },
      ).exec()
    }

    console.log('Demo reels seeded. Existing counters were preserved.')
  } finally {
    await mongoose.disconnect()
  }
}

seed().catch(() => {
  console.error('Reel seed failed. Check MongoDB configuration and availability.')
  process.exitCode = 1
})

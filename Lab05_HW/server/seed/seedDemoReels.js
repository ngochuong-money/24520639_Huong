import 'dotenv/config';

import {
  connectDatabase,
  disconnectDatabase,
} from '../config/database.js';

import EvidenceReel from '../models/EvidenceReel.js';

async function seedDemoReels() {
  if (process.env.NODE_ENV !== 'development') {
    throw new Error(
      'Demo seeding is restricted to development'
    );
  }

  try {
    await connectDatabase();
    await EvidenceReel.init();

    const records = [
      {
        evidenceKey: 'demo-reel-01',
        title: 'SIMULATED — Playback test 01',
        playerTag: 'Himass',
        stage: 'Day 1',
        videoUrl: '/videos/demo-01.mp4',
        fps: 60,
        verticalRecoilDeg: 0.42,
        syncOffsetMs: 12,
        regionalVariance: 0.08,
      },
      {
        evidenceKey: 'demo-reel-02',
        title: 'SIMULATED — Playback test 02',
        playerTag: 'TanVuu',
        stage: 'Day 2',
        videoUrl: '/videos/demo-02.mp4',
        fps: 60,
        verticalRecoilDeg: 0.85,
        syncOffsetMs: 65,
        regionalVariance: 0.21,
      },
    ];

    for (const record of records) {
      await EvidenceReel.updateOne(
        { evidenceKey: record.evidenceKey },
        {
          $set: {
            ...record,
            captionsUrl: '/videos/demo-captions.vtt',
            description:
              'Development fixture only. Not actual player footage.',
            verificationStatus: 'simulated',
            measurementMethod:
              'Synthetic values for interface testing',
            sourceUrl: 'https://example.com/',
            banTimeline: [],
          },
          $setOnInsert: {
            endorsements: 0,
          },
        },
        {
          upsert: true,
          runValidators: true,
        }
      );
    }

    console.info('Two demo reels prepared');
  } finally {
    await disconnectDatabase();
  }
}

seedDemoReels().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});

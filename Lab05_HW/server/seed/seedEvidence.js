import 'dotenv/config';

import {
  connectDatabase,
  disconnectDatabase,
} from '../config/database.js';

import EvidenceReel from '../models/EvidenceReel.js';
import { evidenceData } from './evidenceData.js';

async function seedEvidence() {
  try {
    await connectDatabase();
    await EvidenceReel.init();

    const operations = evidenceData.map((record) => ({
      updateOne: {
        filter: {
          evidenceKey: record.evidenceKey,
        },
        update: {
          $setOnInsert: {
            ...record,
            endorsements: 0,
          },
        },
        upsert: true,
      },
    }));

    const result = await EvidenceReel.bulkWrite(
      operations
    );

    console.info(
      `Inserted: ${result.upsertedCount}`
    );

    console.info(
      `Existing: ${result.matchedCount}`
    );
  } catch {
    console.error('Evidence seeding failed');
    process.exitCode = 1;
  } finally {
    await disconnectDatabase();
  }
}

seedEvidence().catch(() => {
  console.error('Evidence seed cleanup failed');
  process.exitCode = 1;
});

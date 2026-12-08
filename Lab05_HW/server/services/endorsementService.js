import mongoose from 'mongoose';

import EvidenceReel from '../models/EvidenceReel.js';
import AppealSignature from '../models/AppealSignature.js';

export class EndorsementError extends Error {
  constructor(status, code, message) {
    super(message);

    this.name = 'EndorsementError';
    this.status = status;
    this.code = code;
  }
}

export async function endorseReel({
  reelId,
  voterHash,
}) {
  const session = await mongoose.startSession();

  try {
    const result = await session.withTransaction(
      async () => {
        await AppealSignature.create(
          [
            {
              reelId,
              voterHash,
            },
          ],
          {
            session,
          }
        );

        const reel = await EvidenceReel.findOneAndUpdate(
          {
            _id: reelId,
          },
          {
            $inc: {
              endorsements: 1,
            },
          },
          {
            new: true,
            session,
          }
        )
          .select('_id endorsements')
          .lean()
          .exec();

        if (!reel) {
          throw new EndorsementError(
            404,
            'REEL_NOT_FOUND',
            'Evidence reel not found'
          );
        }

        return {
          reelId: reel._id.toString(),
          endorsements: reel.endorsements,
          endorsed: true,
        };
      },
      {
        readPreference: 'primary',
        readConcern: {
          level: 'snapshot',
        },
        writeConcern: {
          w: 'majority',
        },
      }
    );

    return result;
  } catch (error) {
    if (error.code === 11000) {
      throw new EndorsementError(
        409,
        'DUPLICATE_ENDORSEMENT',
        'You have already endorsed this reel'
      );
    }

    throw error;
  } finally {
    await session.endSession();
  }
}

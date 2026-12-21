import mongoose, {
  Schema,
  model,
} from 'mongoose';

import { userIdSchema } from '@s3t/shared';

function internalUserIdField() {
  return {
    type: String,
    required: true,
    validate: {
      validator: (value: string) =>
        userIdSchema.safeParse(value).success,

      message: 'Invalid internal user UUID',
    },
  };
}

const postSchema = new Schema(
  {
    clientRequestId: { type: String, immutable: true },
    authorId: internalUserIdField(),

    text: {
      type: String,
      trim: true,
      default: '',
      maxlength: 1000,
    },

    mediaIds: {
      type: [String],
      default: [],
    },

    likedBy: {
      type: [String],
      default: [],
    },

    verifiedBy: {
      type: [String],
      default: [],
    },

    revision: {
      type: Number,
      default: 1,
      min: 1,
      required: true,
    },
  },
  {
    timestamps: true,
    collection: 'posts',
    strict: 'throw',
  },
);

postSchema.index({ createdAt: -1 });
postSchema.index({ authorId: 1, clientRequestId: 1 }, { unique: true, partialFilterExpression: { clientRequestId: { $type: 'string' } } });

postSchema.index({
  authorId: 1,
  createdAt: -1,
});

postSchema.index({ mediaIds: 1 });

const reelSchema = new Schema(
  {
    authorId: internalUserIdField(),

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    mediaKey: {
      type: String,
      required: true,
      enum: ["handcam-demo.mp4"],
    },
  },
  { timestamps: true, collection: 'reels', strict: 'throw' },
);

reelSchema.index({ createdAt: -1 });

const storySchema = new Schema(
  {
    clientRequestId: { type: String, immutable: true },
    authorId: internalUserIdField(),

    caption: {
      type: String,
      default: '',
      maxlength: 200,
    },

    mediaId: {
      type: String,
      required: true,

      validate: (value: string) =>
        userIdSchema.safeParse(value).success,
    },

    expiresAt: {
      type: Date,
      required: true,
    },

    storyline: {
      type: String,
      enum: ['JUSTICE', 'FOOTBALL'],
      default: 'JUSTICE',
      required: true,
    },

    matchId: {
      type: String,
      default: undefined,
    },

    revision: {
      type: Number,
      default: 1,
      required: true,
    },
  },
  {
    timestamps: true,
    collection: 'stories',
    strict: 'throw',
  },
);

storySchema.index({ createdAt: -1 });
storySchema.index({ authorId: 1, clientRequestId: 1 }, { unique: true, partialFilterExpression: { clientRequestId: { $type: 'string' } } });

storySchema.index({ expiresAt: 1 });

storySchema.index({ authorId: 1 });

storySchema.index({
  storyline: 1,
  expiresAt: 1,
  createdAt: -1,
});

storySchema.index({
  mediaId: 1,
  expiresAt: 1,
});

const dossierSchema = new Schema(
  {
    authorId: internalUserIdField(),

    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 150,
    },

    summary: {
      type: String,
      required: true,
      maxlength: 5000,
    },

    category: {
      type: String,
      enum: ["LEGAL", "COMMUNITY"],
      default: "COMMUNITY",
      required: true,
    },

    postId: {
      type: Schema.Types.ObjectId,
      ref: "Post",
    },

    verificationStatus: {
      type: String,
      enum: [
        "SUBMITTED",
        "UNVERIFIED",
        "VERIFIED",
        "REJECTED",
      ],
      default: "SUBMITTED",
      required: true,
    },
  },
  { timestamps: true, collection: 'dossiers', strict: 'throw' },
);

dossierSchema.index({ createdAt: -1 });
dossierSchema.index({ verificationStatus: 1, createdAt: -1 });
dossierSchema.index({ authorId: 1, createdAt: -1 });

const streakSchema = new Schema(
  {
    teamKey: {
      type: String,
      required: true,
      unique: true,
    },

    consecutiveLosses: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
      validate: Number.isInteger,
    },

    updatedById: internalUserIdField(),
  },
  {
    timestamps: true,
    collection: 'streaks',
    strict: 'throw',
  },
);

export const Post = model('Post', postSchema);

export const Reel = model('Reel', reelSchema);

export const Story = model('Story', storySchema);

export const Dossier = model(
  'Dossier',
  dossierSchema,
);

export const Streak = model(
  'Streak',
  streakSchema,
);

import { MediaAsset } from './media.model.js';
import { Petition, initializePetition } from './petition.model.js';
import { FootballMatch, FootballStandings } from './football.models.js';

import { IdempotencyRecord } from './idempotency.model.js';

import { Appeal } from './appeal.model.js';

export async function initializeCollections():
  Promise<void> {
  if (mongoose.connection.readyState !== 1) {
    throw new Error('MongoDB is not connected');
  }

  await Promise.all([
    Post.init(),
    Reel.init(),
    Story.init(),
    IdempotencyRecord.init(),
    Appeal.init(),
    Dossier.init(),
    Streak.init(),
    MediaAsset.init(),
    Petition.init(),
    FootballMatch.init(),
    FootballStandings.init(),
  ]);
  await initializePetition();
}

import mongoose from 'mongoose';

const { Schema } = mongoose;

const isHttpsUrl = (value) => {
  if (value === null || value === undefined) {
    return true;
  }

  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
};

const isVideoUrl = (value) => {
  if (typeof value === 'string' && /^\/videos\/[a-zA-Z0-9_-]+\.mp4$/.test(value)) return true;
  return isHttpsUrl(value);
};

const timelineSchema = new Schema(
  {
    date: {
      type: Date,
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    sourceUrl: {
      type: String,
      required: true,
      validate: isHttpsUrl,
    },
  },
  { _id: false }
);

const evidenceReelSchema = new Schema(
  {
    evidenceKey: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    playerTag: {
      type: String,
      enum: ['Himass', 'TanVuu'],
      required: true,
    },
    tournament: {
      type: String,
      default: 'PUBG Asia Stars 2026',
    },
    stage: {
      type: String,
      enum: ['Day 1', 'Day 2', 'Investigation'],
      required: true,
    },
    videoUrl: {
      type: String,
      default: null,
      validate: isVideoUrl,
    },
    thumbnailUrl: {
      type: String,
      default: null,
      validate: isHttpsUrl,
    },
    captionsUrl: {
      type: String,
      default: null,
      validate: (value) => (
        typeof value === 'string' && /^\/videos\/[a-zA-Z0-9_-]+\.vtt$/.test(value)
      ) || isHttpsUrl(value),
    },
    sourceUrl: {
      type: String,
      required: true,
      validate: isHttpsUrl,
    },
    evidenceTimestamp: { type: Date, default: null },
    fps: {
      type: Number,
      min: 0,
      default: null,
    },
    verticalRecoilDeg: {
      type: Number,
      default: null,
    },
    syncOffsetMs: {
      type: Number,
      default: null,
    },
    regionalVariance: {
      type: Number,
      min: 0,
      default: null,
    },
    verificationStatus: {
      type: String,
      enum: ['verified', 'unverified', 'simulated'],
      default: 'unverified',
    },
    measurementMethod: {
      type: String,
      default: 'Not measured',
    },
    endorsements: {
      type: Number,
      default: 0,
      min: 0,
    },
    banTimeline: {
      type: [timelineSchema],
      default: [],
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

evidenceReelSchema.index({
  playerTag: 1,
  stage: 1,
  createdAt: -1,
});

export default mongoose.model(
  'EvidenceReel',
  evidenceReelSchema
);

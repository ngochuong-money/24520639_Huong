import mongoose from 'mongoose';

const { Schema } = mongoose;

const appealSignatureSchema = new Schema(
  {
    reelId: {
      type: Schema.Types.ObjectId,
      ref: 'EvidenceReel',
      required: true,
      immutable: true,
    },

    voterHash: {
      type: String,
      required: true,
      immutable: true,
      match: /^[a-f0-9]{64}$/,
      select: false,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

appealSignatureSchema.index(
  {
    reelId: 1,
    voterHash: 1,
  },
  {
    unique: true,
    name: 'unique_reel_voter_signature',
  }
);

export default mongoose.model(
  'AppealSignature',
  appealSignatureSchema
);

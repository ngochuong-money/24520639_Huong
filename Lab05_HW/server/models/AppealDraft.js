import mongoose from 'mongoose';

const appealDraftSchema =
  new mongoose.Schema(
    {
      reelId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'EvidenceReel',
        required: true,
      },

      authorId: {
        type: String,
        required: true,
      },

      verifiedData: {
        type: String,
        required: true,
        minlength: 20,
        maxlength: 2000,
      },

      idempotencyKey: {
        type: String,
        required: true,
      },

      status: {
        type: String,
        enum: ['DRAFT'],
        default: 'DRAFT',
        required: true,
      },
    },

    {
      timestamps: true,
      versionKey: false,
    }
  );

appealDraftSchema.index(
  {
    authorId: 1,
    idempotencyKey: 1,
  },
  {
    unique: true,
  }
);

appealDraftSchema.index({
  authorId: 1,
  createdAt: -1,
});

export default mongoose.model(
  'AppealDraft',
  appealDraftSchema
);

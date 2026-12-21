import { Schema, model } from "mongoose";

const idempotencySchema = new Schema(
  {
    userId: {
      type: String,
      required: true,
      immutable: true,
    },

    clientRequestId: {
      type: String,
      required: true,
      immutable: true,
    },

    operation: {
      type: String,
      required: true,
      immutable: true,
    },

    requestHash: {
      type: String,
      required: true,
      immutable: true,
    },

    response: {
      type: Schema.Types.Mixed,
      required: true,
    },
  },
  {
    timestamps: true,
    collection: "idempotency_records",
  },
);

idempotencySchema.index(
  {
    userId: 1,
    clientRequestId: 1,
  },
  {
    unique: true,
  },
);

export const IdempotencyRecord = model(
  "IdempotencyRecord",
  idempotencySchema,
);

import { Schema, model } from "mongoose";

const appealSchema = new Schema(
  {
    authorId: {
      type: String,
      required: true,
      immutable: true,
    },

    clientRequestId: {
      type: String,
      required: true,
      immutable: true,
    },

    title: {
      type: String,
      required: true,
      maxlength: 150,
    },

    message: {
      type: String,
      required: true,
      maxlength: 2000,
    },

    status: {
      type: String,
      enum: ["DRAFT"],
      default: "DRAFT",
    },
  },

  {
    timestamps: true,
    collection: "community_appeals",
    strict: "throw",
  },
);

appealSchema.index(
  {
    authorId: 1,
    clientRequestId: 1,
  },
  {
    unique: true,
  },
);

export const Appeal = model(
  "Appeal",
  appealSchema,
);

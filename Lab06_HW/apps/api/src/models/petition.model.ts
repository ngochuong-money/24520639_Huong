import { Schema, model } from "mongoose";

export const PETITION_ID = "community-petition";

const petitionSchema = new Schema(
  {
    _id: {
      type: String,
      required: true,
    },

    count: {
      type: Number,
      default: 0,
      min: 0,
      required: true,
    },

    signedBy: {
      type: [String],
      default: [],
      select: false,
    },
  },
  { timestamps: true },
);

export const Petition = model("Petition", petitionSchema);

export async function initializePetition(): Promise<void> {
  await Petition.updateOne(
    { _id: PETITION_ID },
    {
      $setOnInsert: {
        count: 0,
        signedBy: [],
      },
    },
    { upsert: true },
  );
}

import type Pusher from "pusher";
import {
  PETITION_CHANNEL,
  PETITION_EVENT,
  petitionSchema,
} from "@s3t/shared";

import {
  Petition,
  PETITION_ID,
} from "../models/petition.model.js";

export async function getPetition(userId?: string) {
  const petition = await Petition.findById(PETITION_ID)
    .select("+signedBy")
    .orFail();

  return petitionSchema.parse({
    count: petition.count,
    signed: userId
      ? petition.signedBy.includes(userId)
      : false,
  });
}

export async function signPetition(
  userId: string,
  pusher?: Pusher,
) {
  const updated = await Petition.findOneAndUpdate(
    {
      _id: PETITION_ID,
      signedBy: { $ne: userId },
    },
    {
      $inc: { count: 1 },
      $addToSet: { signedBy: userId },
    },
    {
      new: true,
      runValidators: true,
    },
  );

  if (!updated) {
    return getPetition(userId);
  }

  try {
    await pusher?.trigger(
      PETITION_CHANNEL,
      PETITION_EVENT,
      { count: updated.count },
    );
  } catch {
    console.error("Petition broadcast failed");
  }

  return petitionSchema.parse({
    count: updated.count,
    signed: true,
  });
}

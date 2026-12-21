import { z } from "zod";
import { postIdSchema } from "./feed.schema.js";

export const PETITION_CHANNEL = "civic-petition";
export const PETITION_EVENT = "petition-updated";

export const verificationStatusSchema = z.enum([
  "SUBMITTED",
  "UNVERIFIED",
  "VERIFIED",
  "REJECTED",
]);

export const dossierCategorySchema = z.enum([
  "LEGAL",
  "COMMUNITY",
]);

export const createDossierSchema = z.strictObject({
  title: z.string().trim().min(5).max(150),
  summary: z.string().trim().min(20).max(5000),
  category: dossierCategorySchema,
  postId: postIdSchema.optional(),
});

export const dossierSchema = createDossierSchema.extend({
  id: postIdSchema,
  verificationStatus: verificationStatusSchema,
  createdAt: z.iso.datetime(),
});

export const dossierListSchema = z.array(dossierSchema);

export const reelMediaKeySchema = z.enum([
  "handcam-demo.mp4",
]);

export const createReelSchema = z.strictObject({
  title: z.string().trim().min(3).max(150),
  mediaKey: reelMediaKeySchema,
});

export const reelSchema = createReelSchema.extend({
  id: postIdSchema,
});

export const reelListSchema = z.array(reelSchema);

export const petitionEventSchema = z.strictObject({
  count: z.number().int().nonnegative(),
});

export const petitionSchema = petitionEventSchema.extend({
  signed: z.boolean(),
});

export type CreateDossier = z.infer<typeof createDossierSchema>;
export type DossierDto = z.infer<typeof dossierSchema>;
export type ReelDto = z.infer<typeof reelSchema>;
export type PetitionDto = z.infer<typeof petitionSchema>;

export const demoRecoilSignal = [0.2, 0.4, 0.3, 0.7, 0.5, 0.2] as const;

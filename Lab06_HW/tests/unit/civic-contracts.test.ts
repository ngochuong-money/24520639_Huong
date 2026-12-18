import { describe, expect, it } from "vitest";
import {
  createDossierSchema,
  createReelSchema,
  petitionSchema,
} from "@s3t/shared";

describe("Civic contracts", () => {
  it("rejects client-controlled verification status", () => {
    const result = createDossierSchema.safeParse({
      title: "Example evidence dossier",
      summary: "An isolated submission fixture for validation.",
      category: "COMMUNITY",
      verificationStatus: "VERIFIED",
    });

    expect(result.success).toBe(false);
  });

  it("rejects arbitrary reel URLs", () => {
    expect(
      createReelSchema.safeParse({
        title: "Example reel",
        mediaKey: "https://external.example/video.mp4",
      }).success,
    ).toBe(false);
  });

  it("rejects invalid petition counters", () => {
    expect(
      petitionSchema.safeParse({
        count: -1,
        signed: false,
      }).success,
    ).toBe(false);
  });
});

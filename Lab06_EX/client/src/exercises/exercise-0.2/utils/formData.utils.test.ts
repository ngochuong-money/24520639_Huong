import { describe, expect, it } from "vitest";

import { createPostFormData } from "./formData.utils";

describe("Native FormData", () => {
  it("creates native browser FormData", () => {
    const result = createPostFormData({
      caption: "Evidence report",
    });

    expect(result).toBeInstanceOf(FormData);
  });

  it("includes the validated caption", () => {
    const result = createPostFormData({
      caption: "  Evidence report  ",
    });

    expect(result.get("caption")).toBe(
      "Evidence report"
    );
  });

  it("includes the selected media file", () => {
    const media = new File(
      ["test"],
      "evidence.png",
      { type: "image/png" }
    );

    const result = createPostFormData(
      { caption: "Evidence report" },
      media
    );

    expect(result.get("media")).toBeInstanceOf(
      File
    );
  });

  it("rejects an empty caption", () => {
    expect(() =>
      createPostFormData({
        caption: " ",
      })
    ).toThrow();
  });
});

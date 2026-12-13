import { describe, expect, it } from "vitest";
import { healthSchema } from "./health.schema";

describe("Health response schema", () => {
  it("accepts a valid health response", () => {
    const result = healthSchema.safeParse({ status: "ok", service: "Lab 6 API" });
    expect(result.success).toBe(true);
  });

  it("rejects an invalid health response", () => {
    const result = healthSchema.safeParse({ status: "invalid", service: "" });
    expect(result.success).toBe(false);
  });
});

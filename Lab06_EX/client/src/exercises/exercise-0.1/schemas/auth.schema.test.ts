import { describe, expect, it } from "vitest";

import {
  loginSchema,
  registerSchema,
} from "./auth.schema";

describe("Login schema", () => {
  it("accepts valid credentials", () => {
    const result = loginSchema.safeParse({
      email: "student@example.com",
      password: "Password123",
    });

    expect(result.success).toBe(true);
  });

  it("rejects an invalid email", () => {
    const result = loginSchema.safeParse({
      email: "invalid-email",
      password: "Password123",
    });

    expect(result.success).toBe(false);
  });

  it("rejects an empty password", () => {
    const result = loginSchema.safeParse({
      email: "student@example.com",
      password: "",
    });

    expect(result.success).toBe(false);
  });
});

describe("Registration schema", () => {
  const validData = {
    displayName: "Student",
    email: "student@example.com",
    password: "Password123",
    confirmPassword: "Password123",
  };

  it("accepts valid registration data", () => {
    expect(
      registerSchema.safeParse(validData).success
    ).toBe(true);
  });

  it("rejects mismatched passwords", () => {
    expect(
      registerSchema.safeParse({
        ...validData,
        confirmPassword: "Different123",
      }).success
    ).toBe(false);
  });

  it("rejects short passwords", () => {
    expect(
      registerSchema.safeParse({
        ...validData,
        password: "123",
        confirmPassword: "123",
      }).success
    ).toBe(false);
  });

  it("rejects an empty display name", () => {
    expect(
      registerSchema.safeParse({
        ...validData,
        displayName: " ",
      }).success
    ).toBe(false);
  });
});

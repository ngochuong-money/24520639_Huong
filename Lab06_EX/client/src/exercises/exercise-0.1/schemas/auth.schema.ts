import { z } from "zod";

export const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .pipe(z.email("Please enter a valid email address.")),

  password: z
    .string()
    .min(1, "Password is required.")
    .max(128, "Password is too long."),
});

export const registerSchema = z
  .object({
    displayName: z
      .string()
      .trim()
      .min(2, "Name must contain at least 2 characters.")
      .max(50, "Name must not exceed 50 characters."),

    email: z
      .string()
      .trim()
      .pipe(z.email("Please enter a valid email address.")),

    password: z
      .string()
      .min(8, "Password must contain at least 8 characters.")
      .max(128, "Password is too long."),

    confirmPassword: z
      .string()
      .min(1, "Please confirm your password."),
  })
  .refine(
    (data) => data.password === data.confirmPassword,
    {
      message: "Passwords do not match.",
      path: ["confirmPassword"],
    }
  );

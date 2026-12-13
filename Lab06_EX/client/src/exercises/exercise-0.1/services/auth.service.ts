import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut,
} from "firebase/auth";

import { FirebaseError } from "firebase/app";

import { getFirebaseAuth } from "./firebase";

import {
  loginSchema,
  registerSchema,
} from "../schemas/auth.schema";

import type {
  LoginCredentials,
  RegisterCredentials,
} from "../types/auth.types";

export async function loginUser(
  credentials: LoginCredentials
): Promise<void> {
  const data = loginSchema.parse(credentials);

  await signInWithEmailAndPassword(
    getFirebaseAuth(),
    data.email,
    data.password
  );
}

export async function registerUser(
  credentials: RegisterCredentials
): Promise<void> {
  const data = registerSchema.parse(credentials);

  const result = await createUserWithEmailAndPassword(
    getFirebaseAuth(),
    data.email,
    data.password
  );

  await updateProfile(result.user, {
    displayName: data.displayName,
  });
}

export async function logoutUser(): Promise<void> {
  await signOut(getFirebaseAuth());
}

export function getAuthErrorMessage(
  error: unknown
): string {
  if (!(error instanceof FirebaseError)) {
    return "An unexpected error occurred. Please try again.";
  }

  switch (error.code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return "Invalid email or password.";

    case "auth/email-already-in-use":
      return "Unable to register with this email.";

    case "auth/invalid-email":
      return "Invalid email address.";

    case "auth/weak-password":
      return "Please choose a stronger password.";

    case "auth/too-many-requests":
      return "Too many attempts. Please try again later.";

    case "auth/network-request-failed":
      return "Network error. Check your connection.";

    case "auth/operation-not-allowed":
      return "This authentication method is unavailable.";

    default:
      return "Authentication failed. Please try again.";
  }
}

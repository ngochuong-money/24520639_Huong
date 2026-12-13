import type { User } from "firebase/auth";

export interface LoginCredentials {
  email: string;
  password: string;
}

export interface RegisterCredentials {
  displayName: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export type AuthMode = "login" | "register";

export interface AuthContextValue {
  user: User | null;
  loading: boolean;
  error: string | null;

  login: (credentials: LoginCredentials) => Promise<void>;

  register: (
    credentials: RegisterCredentials
  ) => Promise<void>;

  logout: () => Promise<void>;
}

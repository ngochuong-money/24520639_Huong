import {
  useEffect,
  useState,
  useCallback,
  useMemo,
} from "react";

import type { ReactNode } from "react";

import {
  onAuthStateChanged,
  type User,
} from "firebase/auth";

import { AuthContext } from "./AuthContext";
import { firebaseConfigured, getFirebaseAuth } from "../services/firebase";

import {
  loginUser,
  registerUser,
  logoutUser,
  getAuthErrorMessage,
} from "../services/auth.service";

import type {
  LoginCredentials,
  RegisterCredentials,
} from "../types/auth.types";

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({
  children,
}: AuthProviderProps) {
  const [session, setSession] = useState<{
    user: User | null;
    loading: boolean;
    error: string | null;
  }>({
    user: null,
    loading: firebaseConfigured,
    error: firebaseConfigured ? null : "Firebase configuration is missing. Fill in client/.env and restart the dev server.",
  });

  useEffect(() => {
    if (!firebaseConfigured) return;

    const unsubscribe = onAuthStateChanged(
      getFirebaseAuth(),
      (currentUser) => {
        setSession({ user: currentUser, loading: false, error: null });
      },
      (authError) => {
        setSession({ user: null, loading: false, error: getAuthErrorMessage(authError) });
      }
    );

    return unsubscribe;
  }, []);

  const login = useCallback(
    async (credentials: LoginCredentials) => {
      await loginUser(credentials);
    },
    []
  );

  const register = useCallback(
    async (credentials: RegisterCredentials) => {
      await registerUser(credentials);

      setSession({ user: getFirebaseAuth().currentUser, loading: false, error: null });
    },
    []
  );

  const logout = useCallback(async () => {
    await logoutUser();
  }, []);

  const value = useMemo(
    () => ({
      ...session,
      login,
      register,
      logout,
    }),
    [
      login,
      register,
      logout,
      session,
    ]
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

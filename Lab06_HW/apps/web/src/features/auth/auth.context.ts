import {
  createContext,
  useContext,
} from 'react';

import type {
  SessionUser,
} from '@s3t/shared';

export type AuthState =
  | {
      status: 'loading';
    }
  | {
      status: 'anonymous';
    }
  | {
      status: 'authenticated';
      user: SessionUser;
      firebaseUid: string;
    }
  | {
      status: 'unavailable';
    }
  | {
      status: 'error';
      message: string;
    };

export const AuthContext =
  createContext<AuthState | null>(null);

export function useAuth(): AuthState {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      'useAuth must be used within AuthProvider',
    );
  }

  return context;
}

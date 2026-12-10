import { useContext } from 'react';

import {
  AuthStateContext,
  AuthActionsContext,
} from './AuthContext.js';

export function useAuthState() {
  const context = useContext(AuthStateContext);

  if (!context) {
    throw new Error(
      'useAuthState requires AuthProvider'
    );
  }

  return context;
}

export function useAuthActions() {
  const context = useContext(AuthActionsContext);

  if (!context) {
    throw new Error(
      'useAuthActions requires AuthProvider'
    );
  }

  return context;
}

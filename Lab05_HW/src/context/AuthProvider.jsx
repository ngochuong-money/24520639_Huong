import {
  useState,
  useEffect,
  useCallback,
  useMemo,
} from 'react';

import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';

import {
  auth,
  googleProvider,
} from '../config/firebase.js';

import {
  AuthStateContext,
  AuthActionsContext,
} from './AuthContext.js';

export default function AuthProvider({
  children,
}) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(
      auth,
      (currentUser) => {
        setUser(currentUser);
        setLoading(false);
      },
      () => {
        setUser(null);
        setLoading(false);
        setError(
          'Unable to restore authentication session.'
        );
      }
    );

    return unsubscribe;
  }, []);

  const login = useCallback(async () => {
    setBusy(true);
    setError('');

    try {
      await signInWithPopup(
        auth,
        googleProvider
      );
    } catch (loginError) {
      if (
        loginError.code ===
        'auth/popup-closed-by-user'
      ) {
        setError('Sign-in was cancelled.');
      } else if (
        loginError.code === 'auth/popup-blocked'
      ) {
        setError(
          'Allow popups and try signing in again.'
        );
      } else {
        setError(
          'Unable to sign in. Please try again.'
        );
      }
    } finally {
      setBusy(false);
    }
  }, []);

  const logout = useCallback(async () => {
    setBusy(true);
    setError('');

    try {
      await signOut(auth);
    } catch {
      setError(
        'Unable to sign out. Please try again.'
      );
    } finally {
      setBusy(false);
    }
  }, []);

  const state = useMemo(
    () => ({
      user,
      loading,
      busy,
      error,
    }),
    [user, loading, busy, error]
  );

  const actions = useMemo(
    () => ({
      login,
      logout,
    }),
    [login, logout]
  );

  return (
    <AuthActionsContext.Provider value={actions}>
      <AuthStateContext.Provider value={state}>
        {children}
      </AuthStateContext.Provider>
    </AuthActionsContext.Provider>
  );
}

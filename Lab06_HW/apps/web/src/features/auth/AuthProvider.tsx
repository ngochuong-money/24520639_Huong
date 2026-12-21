import {
  useEffect,
  useState,
} from 'react';

import type { ReactNode } from 'react';

import {
  onIdTokenChanged,
} from 'firebase/auth';

import {
  AuthContext,
} from './auth.context';

import type {
  AuthState,
} from './auth.context';

import { firebaseAuth } from './firebase';

import { getSession } from './auth.service';

interface AuthProviderProps {
  children: ReactNode;
}

export default function AuthProvider({
  children,
}: AuthProviderProps) {
  const [state, setState] =
    useState<AuthState>(
      firebaseAuth
        ? { status: 'loading' }
        : { status: 'unavailable' },
    );

  useEffect(() => {
    if (!firebaseAuth) {
      return;
    }

    let request: AbortController | undefined;

    function reconnect() {
      const user = firebaseAuth?.currentUser;
      if (!user) return;
      request?.abort();
      const controller = new AbortController();
      request = controller;
      void getSession(user, controller.signal).then(session => {
        if (!controller.signal.aborted) setState({ status: 'authenticated', user: session, firebaseUid: user.uid });
      }).catch(() => undefined);
    }
    window.addEventListener('online', reconnect);

    const unsubscribe = onIdTokenChanged(
      firebaseAuth,

      (firebaseUser) => {
        request?.abort();

        if (!firebaseUser) {
          setState({
            status: 'anonymous',
          });

          return;
        }

        const controller =
          new AbortController();

        request = controller;

        setState({
          status: 'loading',
        });

        void getSession(
          firebaseUser,
          controller.signal,
        )
          .then((user) => {
            if (!controller.signal.aborted) {
              setState({
                status: 'authenticated',
                user,
                firebaseUid: firebaseUser.uid,
              });
            }
          })
          .catch(() => {
            if (!controller.signal.aborted) {
              setState({
                status: 'error',

                message:
                  'Unable to verify your application session.',
              });
            }
          });
      },
      () => {
        request?.abort();
        setState({ status: 'error', message: 'Unable to read your authentication session.' });
      },
    );

    return () => {
      request?.abort();

      unsubscribe();
      window.removeEventListener('online', reconnect);
    };
  }, []);

  return (
    <AuthContext.Provider value={state}>
      {children}
    </AuthContext.Provider>
  );
}

import {
  LogIn,
  LogOut,
  UserRound,
} from 'lucide-react';

import {
  useAuthState,
  useAuthActions,
} from '../context/useAuth.js';

import styles from './AuthButton.module.css';

export default function AuthButton({ compact = false }) {
  const {
    user,
    loading,
    busy,
    error,
  } = useAuthState();

  const {
    login,
    logout,
  } = useAuthActions();

  if (loading) {
    return (
      <p role="status">
        Checking session...
      </p>
    );
  }

  return (
    <div className={`${styles.wrapper} ${compact ? styles.compact : ''}`}>
      {user ? (
        <div className={styles.account}>
          <UserRound
            size={20}
            aria-hidden="true"
          />

          <span className={styles.name}>
            {user.displayName ||
              'Community member'}
          </span>

          <button
            type="button"
            className={styles.button}
            onClick={logout}
            disabled={busy}
          >
            <LogOut
              size={18}
              aria-hidden="true"
            />

            <span className={styles.buttonLabel}>{busy
              ? 'Signing out...'
              : 'Sign out'}</span>
          </button>
        </div>
      ) : (
        <button
          type="button"
          className={styles.button}
          onClick={login}
          disabled={busy}
        >
          <LogIn
            size={18}
            aria-hidden="true"
          />

          <span className={styles.buttonLabel}>{busy
            ? 'Signing in...'
            : 'Sign in with Google'}</span>
        </button>
      )}

      {error && (
        <p role="alert" className={styles.error}>
          {error}
        </p>
      )}
    </div>
  );
}

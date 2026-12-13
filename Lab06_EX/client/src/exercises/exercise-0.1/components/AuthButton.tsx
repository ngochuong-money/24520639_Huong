import { useState } from "react";
import { firebaseConfigured } from "../services/firebase";

import { useAuth } from "../hooks/useAuth";
import AuthDialog from "./AuthDialog";

import {
  getAuthErrorMessage,
} from "../services/auth.service";

import styles from "../styles/Auth.module.css";

export default function AuthButton() {
  const { user, loading, error, logout } = useAuth();

  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  async function handleLogout() {
    if (pending) return;

    setPending(true);
    setLogoutError("");

    try {
      await logout();
    } catch (authError) {
      setLogoutError(getAuthErrorMessage(authError));
    } finally {
      setPending(false);
    }
  }

  return (
    <div className={styles.authActions}>
      {loading ? (
        <span role="status">
          Loading account...
        </span>
      ) : user ? (
        <>
          <span className={styles.userName}>
            {user.displayName || user.email || "User"}
          </span>

          <button
            type="button"
            className={styles.secondaryButton}
            onClick={handleLogout}
            disabled={pending}
          >
            {pending ? "Signing out..." : "Sign out"}
          </button>
        </>
      ) : (
        <button
          type="button"
          className={styles.primaryButton}
          onClick={() => setOpen(true)}
          disabled={!firebaseConfigured}
        >
          Sign in
        </button>
      )}

      {(error || logoutError) && (
        <p className={styles.error} role="alert">
          {error || logoutError}
        </p>
      )}

      <AuthDialog
        open={open}
        onClose={() => setOpen(false)}
      />
    </div>
  );
}

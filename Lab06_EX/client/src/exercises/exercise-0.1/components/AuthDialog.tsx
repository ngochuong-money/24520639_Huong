import {
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

import type { FormEvent } from "react";

import { useAuth } from "../hooks/useAuth";

import {
  loginSchema,
  registerSchema,
} from "../schemas/auth.schema";

import {
  getAuthErrorMessage,
} from "../services/auth.service";

import type { AuthMode } from "../types/auth.types";

import styles from "../styles/Auth.module.css";

interface AuthDialogProps {
  open: boolean;
  onClose: () => void;
}

export default function AuthDialog({
  open,
  onClose,
}: AuthDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  const titleId = useId();
  const nameId = useId();
  const emailId = useId();
  const passwordId = useId();
  const confirmId = useId();
  const errorId = useId();

  const { login, register } = useAuth();

  const [mode, setMode] = useState<AuthMode>("login");

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [error, setError] = useState("");
  const [invalidField, setInvalidField] = useState("");
  const [pending, setPending] = useState(false);

  const isRegister = mode === "register";

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    }

    if (!open && dialog.open) {
      dialog.close();
    }

    return () => {
      if (dialog.open) {
        dialog.close();
      }
    };
  }, [open]);

  function resetForm() {
    setDisplayName("");
    setEmail("");
    setPassword("");
    setConfirmPassword("");
    setError("");
    setInvalidField("");
  }

  function handleClose() {
    if (pending) return;

    resetForm();
    setMode("login");
    onClose();
  }

  function switchMode() {
    setMode((previous) =>
      previous === "login" ? "register" : "login"
    );

    setPassword("");
    setConfirmPassword("");
    setError("");
    setInvalidField("");
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (pending) return;

    setError("");
    setInvalidField("");

    const result = isRegister
      ? registerSchema.safeParse({
          displayName,
          email,
          password,
          confirmPassword,
        })
      : loginSchema.safeParse({
          email,
          password,
        });

    if (!result.success) {
      setInvalidField(String(result.error.issues[0]?.path[0] ?? ""));
      setError(
        result.error.issues[0]?.message ??
          "Invalid form data."
      );

      return;
    }

    setPending(true);

    try {
      if (isRegister) {
        await register({
          displayName,
          email,
          password,
          confirmPassword,
        });
      } else {
        await login({
          email,
          password,
        });
      }

      resetForm();
      setMode("login");
      onClose();
    } catch (authError) {
      setError(getAuthErrorMessage(authError));
    } finally {
      setPending(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        handleClose();
      }}
    >
      <div className={styles.dialogHeader}>
        <h2 id={titleId}>
          {isRegister
            ? "Create account"
            : "Welcome back"}
        </h2>

        <button
          type="button"
          className={styles.closeButton}
          aria-label="Close authentication dialog"
          disabled={pending}
          onClick={handleClose}
        >
          ×
        </button>
      </div>

      <p className={styles.description}>
        {isRegister
          ? "Join the EvidenceHub community."
          : "Sign in to your EvidenceHub account."}
      </p>

      <form
        className={styles.form}
        onSubmit={handleSubmit}
        aria-busy={pending}
        aria-describedby={error ? errorId : undefined}
      >
        {isRegister && (
          <div className={styles.field}>
            <label htmlFor={nameId}>
              Full name
            </label>

            <input
              id={nameId}
              name="displayName"
              aria-invalid={invalidField === "displayName" || undefined}
              aria-describedby={invalidField === "displayName" ? errorId : undefined}
              type="text"
              autoComplete="name"
              value={displayName}
              onChange={(event) =>
                setDisplayName(event.target.value)
              }
              required
              maxLength={50}
              disabled={pending}
            />
          </div>
        )}

        <div className={styles.field}>
          <label htmlFor={emailId}>
            Email address
          </label>

          <input
            id={emailId}
            name="email"
              aria-invalid={invalidField === "email" || undefined}
              aria-describedby={invalidField === "email" ? errorId : undefined}
            type="email"
            autoComplete="email"
            value={email}
            onChange={(event) =>
              setEmail(event.target.value)
            }
            required
            disabled={pending}
          />
        </div>

        <div className={styles.field}>
          <label htmlFor={passwordId}>
            Password
          </label>

          <input
            id={passwordId}
            name="password"
              aria-invalid={invalidField === "password" || undefined}
              aria-describedby={invalidField === "password" ? errorId : undefined}
            type="password"
            autoComplete={
              isRegister
                ? "new-password"
                : "current-password"
            }
            value={password}
            onChange={(event) =>
              setPassword(event.target.value)
            }
            required
            maxLength={128}
            disabled={pending}
          />
        </div>

        {isRegister && (
          <div className={styles.field}>
            <label htmlFor={confirmId}>
              Confirm password
            </label>

            <input
              id={confirmId}
              name="confirmPassword"
              aria-invalid={invalidField === "confirmPassword" || undefined}
              aria-describedby={invalidField === "confirmPassword" ? errorId : undefined}
              type="password"
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) =>
                setConfirmPassword(event.target.value)
              }
              required
              disabled={pending}
            />
          </div>
        )}

        {error && (
          <p
            id={errorId}
            className={styles.error}
            role="alert"
          >
            {error}
          </p>
        )}

        <button
          type="submit"
          className={styles.primaryButton}
          disabled={pending}
        >
          {pending
            ? "Please wait..."
            : isRegister
              ? "Create account"
              : "Sign in"}
        </button>

        <button
          type="button"
          className={styles.switchButton}
          onClick={switchMode}
          disabled={pending}
        >
          {isRegister
            ? "Already have an account? Sign in"
            : "New to EvidenceHub? Create an account"}
        </button>
      </form>
    </dialog>
  );
}

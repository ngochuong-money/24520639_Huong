import {
  useId,
  useState,
} from 'react';

import type { FormEvent } from 'react';

import {
  Link,
  Navigate,
} from 'react-router-dom';

import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
} from 'firebase/auth';

import { z } from 'zod';

import Card from '../../components/ui/Card';

import Button from '../../components/ui/Button';

import PageHeader from '../../components/ui/PageHeader';

import {
  LoadingState,
  ErrorState,
} from '../../components/ui/Feedback';

import { firebaseAuth } from './firebase';

import { useAuth } from './auth.context';

import styles from './Auth.module.css';

const loginSchema = z.object({
  email: z.email(),

  password: z.string().min(
    1,
    'Enter your password.',
  ),
});

const registerSchema = z.object({
  email: z.email(),

  password: z.string().min(
    8,
    'Use at least 8 characters.',
  ),
});

interface AuthPageProps {
  mode: 'login' | 'register';
}

export default function AuthPage({
  mode,
}: AuthPageProps) {
  const auth = useAuth();

  const [email, setEmail] = useState('');

  const [password, setPassword] = useState('');

  const [pending, setPending] = useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const [fieldErrors, setFieldErrors] =
    useState<{
      email?: string;
      password?: string;
    }>({});

  const emailId = useId();

  const passwordId = useId();

  const isRegister = mode === 'register';

  if (auth.status === 'authenticated') {
    return <Navigate to="/profile" replace />;
  }

  if (!firebaseAuth) {
    return (
      <ErrorState
        pageHeading
        title="Authentication unavailable"
        message="Configure Firebase to enable authentication."
      />
    );
  }

  if (auth.status === 'loading') {
    return (
      <>
        <h1 className="sr-only">{isRegister ? 'Register' : 'Sign in'}</h1>
        <LoadingState />
      </>
    );
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();

    if (!firebaseAuth || pending) {
      return;
    }

    setError(null);

    const schema = isRegister
      ? registerSchema
      : loginSchema;

    const parsed = schema.safeParse({
      email: email.trim(),
      password,
    });

    if (!parsed.success) {
      const errors: {
        email?: string;
        password?: string;
      } = {};

      for (const issue of parsed.error.issues) {
        const field = issue.path[0];

        if (
          field === 'email' ||
          field === 'password'
        ) {
          errors[field] = issue.message;
        }
      }

      setFieldErrors(errors);

      return;
    }

    setFieldErrors({});

    setPending(true);

    try {
      if (isRegister) {
        await createUserWithEmailAndPassword(
          firebaseAuth,
          parsed.data.email,
          parsed.data.password,
        );
      } else {
        await signInWithEmailAndPassword(
          firebaseAuth,
          parsed.data.email,
          parsed.data.password,
        );
      }

      setPassword('');
    } catch {
      setError(
        isRegister
          ? 'Unable to create your account.'
          : 'Unable to sign in. Check your credentials.',
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <div className={styles.container}>
      <PageHeader
        title={
          isRegister
            ? 'Create account'
            : 'Sign in'
        }
        description="Access your S3T Pulse workspace."
      />

      <Card aria-label="Authentication form">
        <form
          className={styles.form}
          onSubmit={handleSubmit}
          noValidate
        >
          <div className={styles.field}>
            <label htmlFor={emailId}>
              Email address
            </label>

            <input
              id={emailId}
              name="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              aria-invalid={Boolean(
                fieldErrors.email,
              )}
              aria-describedby={
                fieldErrors.email
                  ? `${emailId}-error`
                  : undefined
              }
              onChange={(event) =>
                setEmail(event.target.value)
              }
            />

            {fieldErrors.email && (
              <p
                id={`${emailId}-error`}
                className={styles.error}
                role="alert"
              >
                {fieldErrors.email}
              </p>
            )}
          </div>

          <div className={styles.field}>
            <label htmlFor={passwordId}>
              Password
            </label>

            <input
              id={passwordId}
              name="password"
              type="password"
              autoComplete={
                isRegister
                  ? 'new-password'
                  : 'current-password'
              }
              required
              value={password}
              aria-invalid={Boolean(
                fieldErrors.password,
              )}
              aria-describedby={
                fieldErrors.password
                  ? `${passwordId}-error`
                  : undefined
              }
              onChange={(event) =>
                setPassword(event.target.value)
              }
            />

            {fieldErrors.password && (
              <p
                id={`${passwordId}-error`}
                className={styles.error}
                role="alert"
              >
                {fieldErrors.password}
              </p>
            )}
          </div>

          {error && (
            <p
              role="alert"
              className={styles.error}
            >
              {error}
            </p>
          )}

          {auth.status === 'error' && (
            <p
              role="alert"
              className={styles.error}
            >
              {auth.message}
            </p>
          )}

          <Button
            type="submit"
            disabled={pending}
          >
            {pending
              ? 'Please wait...'
              : isRegister
                ? 'Create account'
                : 'Sign in'}
          </Button>
        </form>

        <Link
          className={styles.accountLink}
          to={isRegister ? '/login' : '/register'}
        >
          {isRegister
            ? 'Already have an account? Sign in'
            : 'Create a new account'}
        </Link>
      </Card>
    </div>
  );
}

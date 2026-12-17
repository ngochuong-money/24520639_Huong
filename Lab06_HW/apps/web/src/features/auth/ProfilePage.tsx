import { useState } from 'react';

import { signOut } from 'firebase/auth';

import PageHeader from
  '../../components/ui/PageHeader';

import Card from '../../components/ui/Card';

import Button from '../../components/ui/Button';

import { useAuth } from './auth.context';

import { firebaseAuth } from './firebase';

import styles from './Auth.module.css';

export default function ProfilePage() {
  const auth = useAuth();

  const [error, setError] =
    useState<string | null>(null);

  const [pending, setPending] = useState(false);

  if (
    auth.status !== 'authenticated' ||
    !firebaseAuth
  ) {
    return null;
  }

  const { user } = auth;

  async function handleSignOut(): Promise<void> {
    if (!firebaseAuth || pending) {
      return;
    }

    setPending(true);

    try {
      await signOut(firebaseAuth);
    } catch {
      setError('Unable to sign out.');
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <PageHeader
        title="My profile"
        description="Manage your application session."
      />

      <Card aria-label="Account information">
        <dl className={styles.userDetails}>
          <dt>Email</dt>

          <dd>
            {user.email ?? 'Not available'}
          </dd>

          <dt>Internal user ID</dt>

          <dd>{user.id}</dd>

          <dt>Assigned roles</dt>

          <dd>{user.roles.join(', ')}</dd>
        </dl>

        {error && (
          <p
            role="alert"
            className={styles.error}
          >
            {error}
          </p>
        )}

        <Button
          variant="secondary"
          disabled={pending}
          onClick={() => {
            void handleSignOut();
          }}
        >
          {pending ? 'Signing out...' : 'Sign out'}
        </Button>
      </Card>
    </>
  );
}

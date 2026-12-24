import {
  Link,
  Navigate,
  Outlet,
} from 'react-router-dom';

import type { Role } from '@s3t/shared';

import {
  LoadingState,
  ErrorState,
} from '../../components/ui/Feedback';

import styles from './Auth.module.css';

import { useAuth } from './auth.context';

interface RequireAuthProps {
  roles?: Role[];
}

export default function RequireAuth({
  roles,
}: RequireAuthProps) {
  const auth = useAuth();

  if (auth.status === 'loading') {
    return (
      <>
        <h1 className="sr-only">Verifying your session</h1>
        <LoadingState message="Verifying your session..." />
      </>
    );
  }

  if (auth.status === 'anonymous') {
    return <Navigate to="/login" replace />;
  }

  if (auth.status === 'unavailable') {
    return (
      <ErrorState
          pageHeading
          title="Authentication unavailable"
        message="Firebase has not been configured."
      />
    );
  }

  if (auth.status === 'error') {
    return (
      <>
        <ErrorState
          pageHeading
          title="Session verification failed"
          message={auth.message}
        />

        <Link className={styles.accountLink} to="/login">
          Return to sign in
        </Link>
      </>
    );
  }

  if (
    roles &&
    !auth.user.roles.some(
      (role) => roles.includes(role),
    )
  ) {
    return (
      <>
        <ErrorState
          pageHeading
          title="Access denied"
          message="You do not have the required permissions."
        />

        <Link className={styles.accountLink} to="/">
          Return to overview
        </Link>
      </>
    );
  }

  return <Outlet />;
}

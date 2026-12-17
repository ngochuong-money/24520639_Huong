import {
  useEffect,
  useId,
  useState,
} from 'react';

import type { FormEvent } from 'react';

import {
  grantRoleSchema,
  userIdSchema,
} from '@s3t/shared';

import type { AuditLog } from '@s3t/shared';

import PageHeader from
  '../../components/ui/PageHeader';

import Card from '../../components/ui/Card';

import Button from '../../components/ui/Button';

import {
  LoadingState,
  EmptyState,
  ErrorState,
} from '../../components/ui/Feedback';

import { useAuth } from '../auth/auth.context';

import {
  getAuditLogs,
  grantUserRole,
} from './admin.service';

import styles from './Audit.module.css';

type AuditState =
  | { status: 'loading' }
  | { status: 'error' }
  | {
      status: 'success';
      logs: AuditLog[];
    };

export default function AuditPage() {
  const auth = useAuth();

  const [state, setState] =
    useState<AuditState>({
      status: 'loading',
    });

  const [version, setVersion] = useState(0);

  const [targetId, setTargetId] = useState('');

  const [role, setRole] = useState('MODERATOR');

  const [pending, setPending] = useState(false);

  const [message, setMessage] = useState('');

  const [error, setError] = useState('');

  const targetFieldId = useId();

  const roleFieldId = useId();

  const errorId = useId();

  const isAdmin =
    auth.status === 'authenticated' &&
    auth.user.roles.includes('ADMIN');

  useEffect(() => {
    const controller = new AbortController();

    void getAuditLogs(controller.signal)
      .then((logs) => {
        if (!controller.signal.aborted) {
          setState({
            status: 'success',
            logs,
          });
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setState({
            status: 'error',
          });
        }
      });

    return () => {
      controller.abort();
    };
  }, [version]);

  async function handleGrant(
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();

    if (!isAdmin || pending) {
      return;
    }

    const id = userIdSchema.safeParse(
      targetId.trim(),
    );

    const input = grantRoleSchema.safeParse({
      role,
    });

    setError('');
    setMessage('');

    if (!id.success || !input.success) {
      setError(
        'Enter a valid user UUID and role.',
      );

      return;
    }

    setPending(true);

    try {
      const result = await grantUserRole(
        id.data,
        input.data,
      );

      setMessage(
        result.added
          ? 'Role granted successfully.'
          : 'This role is already assigned.',
      );

      setVersion((current) => current + 1);
    } catch {
      setError('Unable to grant the role.');
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <PageHeader
        title="Moderation audit log"
        description="Review recent administrative activity."
      />

      {isAdmin && (
        <Card aria-label="Role management">
          <h2>Grant user role</h2>

          <form
            className={styles.form}
            onSubmit={handleGrant}
            noValidate
          >
            <div className={styles.field}>
              <label htmlFor={targetFieldId}>
                Target user UUID
              </label>

              <input
                id={targetFieldId}
                value={targetId}
                required
                aria-invalid={Boolean(error)}
                aria-describedby={
                  error ? errorId : undefined
                }
                onChange={(event) =>
                  setTargetId(event.target.value)
                }
              />
            </div>

            <div className={styles.field}>
              <label htmlFor={roleFieldId}>
                Role
              </label>

              <select
                id={roleFieldId}
                value={role}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? errorId : undefined}
                onChange={(event) =>
                  setRole(event.target.value)
                }
              >
                <option value="MODERATOR">
                  Moderator
                </option>

                <option value="ADMIN">
                  Admin
                </option>
              </select>
            </div>

            {error && (
              <p
                id={errorId}
                role="alert"
                className={styles.error}
              >
                {error}
              </p>
            )}

            {message && (
              <p role="status">
                {message}
              </p>
            )}

            <Button
              type="submit"
              disabled={pending}
            >
              {pending
                ? 'Granting role...'
                : 'Grant role'}
            </Button>
          </form>
        </Card>
      )}

      <Card
        aria-label="Audit records"
        className={styles.logs ?? ''}
      >
        <h2>Recent activity</h2>

        {state.status === 'loading' && (
          <LoadingState
            message="Loading audit records..."
          />
        )}

        {state.status === 'error' && (
          <ErrorState
            message="Unable to load audit records."
            onRetry={() => {
              setState({
                status: 'loading',
              });

              setVersion(
                (current) => current + 1,
              );
            }}
          />
        )}

        {state.status === 'success' &&
          state.logs.length === 0 && (
            <EmptyState
              title="No audit records"
              description="Administrative activity will appear here."
            />
          )}

        {state.status === 'success' &&
          state.logs.length > 0 && (
            <ul className={styles.entries}>
              {state.logs.map((entry) => (
                <li key={entry.id}>
                  <h3>{entry.action}</h3>

                  <dl>
                    <dt>Actor</dt>
                    <dd>{entry.actorId}</dd>

                    <dt>Target</dt>
                    <dd>{entry.targetId}</dd>

                    <dt>Type</dt>
                    <dd>{entry.targetType}</dd>

                    {entry.details && (
                      <>
                        <dt>Details</dt>
                        <dd>{entry.details}</dd>
                      </>
                    )}

                    <dt>Timestamp</dt>

                    <dd>
                      <time
                        dateTime={
                          entry.actionTimestamp
                        }
                      >
                        {
                          new Date(
                            entry.actionTimestamp,
                          ).toLocaleString()
                        }
                      </time>
                    </dd>
                  </dl>
                </li>
              ))}
            </ul>
          )}
      </Card>
    </>
  );
}

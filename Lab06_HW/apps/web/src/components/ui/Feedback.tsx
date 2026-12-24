import {
  AlertCircle,
  Inbox,
  LoaderCircle,
} from 'lucide-react';

import Button from './Button';

import styles from './Feedback.module.css';

interface LoadingStateProps {
  message?: string;
}

export function LoadingState({
  message = 'Loading...',
}: LoadingStateProps) {
  return (
    <div
      className={styles.feedback}
      role="status"
      aria-live="polite"
      aria-busy="true"
    >
      <LoaderCircle
        size={28}
        className={styles.spinner}
        aria-hidden="true"
      />

      <p>{message}</p>
    </div>
  );
}

interface EmptyStateProps {
  title: string;
  description: string;
}

export function EmptyState({
  title,
  description,
}: EmptyStateProps) {
  return (
    <div className={styles.feedback}>
      <Inbox
        size={36}
        aria-hidden="true"
      />

      <h2>{title}</h2>

      <p>{description}</p>
    </div>
  );
}

interface ErrorStateProps {
  title?: string;
  pageHeading?: boolean;
  message: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = 'Something went wrong',
  pageHeading = false,
  message,
  onRetry,
}: ErrorStateProps) {
  return (
    <div className={styles.feedback}>
      <AlertCircle
        className={styles.errorIcon}
        size={32}
        aria-hidden="true"
      />

      <div role="alert">
        {pageHeading ? <h1>{title}</h1> : <h2>{title}</h2>}

        <p>{message}</p>
      </div>

      {onRetry && (
        <Button
          variant="secondary"
          onClick={onRetry}
        >
          Try again
        </Button>
      )}
    </div>
  );
}

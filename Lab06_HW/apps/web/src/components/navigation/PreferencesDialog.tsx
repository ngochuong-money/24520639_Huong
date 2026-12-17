import {
  useId,
  useState,
} from 'react';

import type { FormEvent } from 'react';

import { z } from 'zod';

import {
  useUIState,
  useUIDispatch,
} from '../../hooks/useUI';

import Dialog from '../ui/Dialog';

import Button from '../ui/Button';

import styles from './PreferencesDialog.module.css';

const preferencesSchema = z.object({
  theme: z.enum(['dark', 'light']),
});

interface PreferencesDialogProps {
  onClose: () => void;
}

export default function PreferencesDialog({
  onClose,
}: PreferencesDialogProps) {
  const { theme } = useUIState();

  const dispatch = useUIDispatch();

  const [selectedTheme, setSelectedTheme] =
    useState<string>(theme);

  const [error, setError] =
    useState<string | null>(null);

  const fieldId = useId();

  const errorId = useId();

  function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ): void {
    event.preventDefault();

    const result = preferencesSchema.safeParse({
      theme: selectedTheme,
    });

    if (!result.success) {
      setError('Select a valid theme.');

      return;
    }

    dispatch({
      type: 'SET_THEME',
      payload: result.data.theme,
    });

    onClose();
  }

  return (
    <Dialog
      open
      title="Display preferences"
      description="Customize the appearance of S3T Pulse."
      onClose={onClose}
    >
      <form
        className={styles.form}
        onSubmit={handleSubmit}
      >
        <div className={styles.field}>
          <label htmlFor={fieldId}>
            Color theme
          </label>

          <select
            id={fieldId}
            name="theme"
            value={selectedTheme}
            required
            aria-invalid={Boolean(error)}
            aria-describedby={
              error ? errorId : undefined
            }
            onChange={(event) => {
              setSelectedTheme(
                event.target.value,
              );

              setError(null);
            }}
          >
            <option value="" disabled>
              Select a theme
            </option>

            <option value="dark">
              Dark
            </option>

            <option value="light">
              Light
            </option>
          </select>

          {error && (
            <p
              id={errorId}
              role="alert"
              className={styles.error}
            >
              {error}
            </p>
          )}
        </div>

        <div className={styles.actions}>
          <Button
            variant="secondary"
            onClick={onClose}
          >
            Cancel
          </Button>

          <Button type="submit">
            Save preferences
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

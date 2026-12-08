import { memo } from 'react';

import {
  ThumbsUp,
  Check,
  LoaderCircle,
} from 'lucide-react';

import useEndorsement from '../hooks/useEndorsement.js';

import styles from './EndorseButton.module.css';

const EndorseButton = memo(
  function EndorseButton({
    reelId,
    endorsements = 0,
  }) {
    const {
      pending,
      endorsed,
      message,
      error,
      endorse,
    } = useEndorsement(reelId);

    return (
      <div className={styles.wrapper}>
        <div className={styles.row}>
          <div className={styles.counter}>
            <strong>
              {endorsements.toLocaleString('en-US')}
            </strong>

            <span>Endorsements</span>
          </div>

          <button
            type="button"
            className={styles.button}
            disabled={pending || endorsed}
            aria-pressed={endorsed}
            aria-busy={pending}
            onClick={endorse}
          >
            {pending ? (
              <LoaderCircle
                className={styles.spinner}
                size={18}
                aria-hidden="true"
              />
            ) : endorsed ? (
              <Check size={18} aria-hidden="true" />
            ) : (
              <ThumbsUp size={18} aria-hidden="true" />
            )}

            <span>
              {pending
                ? 'Submitting...'
                : endorsed
                  ? 'Endorsed'
                  : 'Endorse'}
            </span>
          </button>
        </div>

        <p
          role="status"
          className={
            error
              ? styles.error
              : styles.message
          }
        >
          {message}
        </p>
      </div>
    );
  }
);

export default EndorseButton;

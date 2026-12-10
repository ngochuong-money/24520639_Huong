import { useEffect, useRef } from 'react';

import { ShieldCheck } from 'lucide-react';

import styles from './AppealConsent.module.css';

export default function AppealConsent({
  payload,
  onApprove,
  onDeny,
}) {
  const dialogRef = useRef(null);
  const denyRef = useRef(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    const previousFocus = document.activeElement;

    if (!dialog.open) {
      dialog.showModal();
    }

    denyRef.current?.focus();

    return () => {
      if (dialog.open) {
        dialog.close();
      }

      if (previousFocus?.isConnected) {
        previousFocus.focus();
      }
    };
  }, []);

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby="appeal-consent-title"
      aria-describedby="appeal-consent-description"
      onCancel={(event) => {
        event.preventDefault();
        onDeny();
      }}
    >
      <header className={styles.header}>
        <ShieldCheck
          size={32}
          aria-hidden="true"
        />

        <div>
          <h2 id="appeal-consent-title">
            Review agent action
          </h2>

          <p id="appeal-consent-description">
            Approve only if you intend to save
            this exact private draft.
          </p>
        </div>
      </header>

      <dl className={styles.details}>
        <dt>Requested tool</dt>
        <dd>draftCommunityAppeal</dd>

        <dt>Evidence ID</dt>
        <dd>{payload.reelId}</dd>

        <dt>Proposed appeal</dt>
        <dd className={styles.content}>
          {payload.verifiedData}
        </dd>

        <dt>Action</dt>
        <dd>Create one private appeal draft.</dd>
      </dl>

      <p className={styles.notice}>
        Nothing will be submitted publicly.
        This action will modify application data.
      </p>

      <div className={styles.actions}>
        <button
          ref={denyRef}
          type="button"
          className={styles.deny}
          onClick={(event) => {
            if (event.nativeEvent.isTrusted) {
              onDeny();
            }
          }}
        >
          Deny
        </button>

        <button
          type="button"
          className={styles.approve}
          onClick={(event) => {
            if (event.nativeEvent.isTrusted) {
              onApprove();
            }
          }}
        >
          Approve draft
        </button>
      </div>
    </dialog>
  );
}

import {
  useEffect,
  useId,
  useRef,
} from 'react';

import type { ReactNode } from 'react';

import { X } from 'lucide-react';

import Button from './Button';

import styles from './Dialog.module.css';

interface DialogProps {
  open: boolean;
  title: string;
  description?: string;
  children: ReactNode;
  onClose: () => void;
  variant?: 'modal' | 'drawer';
}

export default function Dialog({
  open,
  title,
  description,
  children,
  onClose,
  variant = 'modal',
}: DialogProps) {
  const dialogRef =
    useRef<HTMLDialogElement>(null);

  const titleId = useId();

  const descriptionId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;

    if (!dialog) {
      return;
    }

    const trigger = document.activeElement;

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
      // React may detach a conditionally rendered dialog before passive
      // cleanup; restore its opener explicitly in that case.
      if (open && trigger instanceof HTMLElement && trigger.isConnected) {
        trigger.focus();
      }
    };
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      className={[
        styles.dialog,
        styles[variant],
      ].join(' ')}
      aria-labelledby={titleId}
      aria-describedby={
        description
          ? descriptionId
          : undefined
      }
      onCancel={(event) => {
        event.preventDefault();

        onClose();
      }}
      onClose={(event) => {
        if (open && !event.currentTarget.open) {
          onClose();
        }
      }}
      onClick={(event) => {
        if (
          event.target === event.currentTarget
        ) {
          const rect =
            event.currentTarget.getBoundingClientRect();

          const outside =
            event.clientX < rect.left ||
            event.clientX > rect.right ||
            event.clientY < rect.top ||
            event.clientY > rect.bottom;

          if (outside) {
            onClose();
          }
        }
      }}
    >
      <div className={styles.header}>
        <h2 id={titleId}>{title}</h2>

        <Button
          variant="ghost"
          aria-label={`Close ${title}`}
          onClick={onClose}
        >
          <X size={20} aria-hidden="true" />
        </Button>
      </div>

      {description && (
        <p
          id={descriptionId}
          className={styles.description}
        >
          {description}
        </p>
      )}

      <div className={styles.content}>
        {children}
      </div>
    </dialog>
  );
}

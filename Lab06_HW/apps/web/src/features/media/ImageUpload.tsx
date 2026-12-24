import {
  useEffect,
  useRef,
  useState,
} from 'react';

import type { FormEvent } from 'react';

import {
  signMediaSchema,
} from '@s3t/shared';

import type {
  MediaResult,
  SignedUpload,
} from '@s3t/shared';

import Button from '../../components/ui/Button';

import Card from '../../components/ui/Card';

import {
  signImage,
  uploadToMediaStorage,
  completeImage,
  uploadAvatar,
} from './media.service';

import styles from './ImageUpload.module.css';

type UploadStatus =
  | 'idle'
  | 'uploading'
  | 'verifying'
  | 'success'
  | 'error'
  | 'cancelled';

interface ImageUploadProps {
  imageOnly?: boolean;
  onUploaded?: (result: MediaResult) => void;
}

export default function ImageUpload({ imageOnly = false, onUploaded }: ImageUploadProps) {
  const [file, setFile] = useState<File | null>(null);

  const [mode, setMode] =
    useState<'image' | 'avatar'>('image');

  const [status, setStatus] =
    useState<UploadStatus>('idle');

  const [progress, setProgress] = useState(0);

  const [error, setError] = useState('');

  const [result, setResult] =
    useState<MediaResult | null>(null);

  const controllerRef =
    useRef<AbortController | null>(null);

  const ticketRef =
    useRef<SignedUpload | null>(null);

  const busy =
    status === 'uploading' ||
    status === 'verifying';

  useEffect(() => {
    return () => {
      controllerRef.current?.abort();
    };
  }, []);

  function reset(): void {
    ticketRef.current = null;
    setStatus('idle');
    setProgress(0);
    setError('');
    setResult(null);
  }

  function cancel(): void {
    controllerRef.current?.abort();
    controllerRef.current = null;

    setStatus('cancelled');
  }

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();

    if (!file || controllerRef.current) {
      return;
    }

    const validation = signMediaSchema.safeParse({
      contentType: file.type,
      size: file.size,
    });

    if (!validation.success) {
      setStatus('error');

      setError(
        'Select a JPEG, PNG or WebP image up to 5 MB.',
      );

      return;
    }

    const controller = new AbortController();

    controllerRef.current = controller;

    setStatus('uploading');
    setError('');
    setProgress(0);

    try {
      let uploaded: MediaResult;

      if (mode === 'avatar') {
        uploaded = await uploadAvatar(
          file,
          controller.signal,
        );
      } else {
        let ticket = ticketRef.current;

        if (
          !ticket ||
          ticket.finalizeExpiresAt <= Date.now()
        ) {
          const signed = await signImage(
            file,
            controller.signal,
          );

          await uploadToMediaStorage(
            signed,
            file,
            controller.signal,
            (value) => {
              if (!controller.signal.aborted) {
                setProgress(value);
              }
            },
          );

          if (controller.signal.aborted) {
            return;
          }

          ticketRef.current = signed;
          ticket = signed;
        }

        setStatus('verifying');
        setProgress(100);

        uploaded = await completeImage(
          ticket.ticket,
          controller.signal,
        );
      }

      if (controller.signal.aborted) {
        return;
      }

      ticketRef.current = null;

      setResult(uploaded);
      setProgress(100);
      setStatus('success');
      onUploaded?.(uploaded);
    } catch (error: unknown) {
      if (controller.signal.aborted) {
        return;
      }

      setStatus('error');

      setError(
        error instanceof Error
          ? error.message
          : 'Unable to upload the image',
      );
    } finally {
      if (controllerRef.current === controller) {
        controllerRef.current = null;
      }
    }
  }

  return (
    <Card aria-label="Media upload">
      <form
        className={styles.form}
        onSubmit={handleSubmit}
      >
        <div className={styles.field}>
          <label htmlFor="upload-mode">
            Upload type
          </label>

          <select
            id="upload-mode"
            value={mode}
            disabled={busy}
            onChange={(event) => {
              setMode(
                event.target.value === 'avatar'
                  ? 'avatar'
                  : 'image',
              );

              reset();
            }}
          >
            <option value="image">
              Direct media upload
            </option>

            {!imageOnly && (<option value="avatar">Avatar upload</option>)}
          </select>
        </div>

        <div className={styles.field}>
          <label htmlFor="media-file">
            Select image
          </label>

          <input
            id="media-file"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            required
            disabled={busy}
            aria-invalid={status === 'error'}
            aria-describedby="media-help"
            onChange={(event) => {
              setFile(
                event.target.files?.[0] ?? null,
              );

              reset();
            }}
          />

          <p id="media-help">
            JPEG, PNG or WebP, maximum 5 MB.
          </p>
        </div>

        {busy && (
          <>
            <progress
              aria-label="Upload progress"
              max={100}
              value={
                mode === 'image'
                  ? progress
                  : undefined
              }
            />

            <p role="status">
              {status === 'verifying'
                ? 'Verifying uploaded media...'
                : mode === 'image'
                  ? `Uploading: ${progress}%`
                  : 'Uploading avatar...'}
            </p>
          </>
        )}

        {error && (
          <p
            role="alert"
            className={styles.error}
          >
            {error}
          </p>
        )}

        {status === 'cancelled' && (
          <p role="status">
            Upload cancelled locally. You can retry.
          </p>
        )}

        <div className={styles.actions}>
          <Button
            type="submit"
            disabled={!file || busy || Boolean(result)}
          >
            {
              status === 'error' ||
              status === 'cancelled'
                ? 'Retry upload'
                : busy
                  ? 'Uploading...'
                  : 'Upload image'
            }
          </Button>

          {busy && (
            <Button
              variant="secondary"
              onClick={cancel}
            >
              Cancel upload
            </Button>
          )}
        </div>
      </form>

      {result && (
        <section className={styles.result}>
          <h2>Verified media</h2>

          <p role="status">
            Upload completed successfully.
          </p>

          <img
            src={result.viewUrl}
            alt="Successfully verified uploaded image"
            referrerPolicy="no-referrer"
          />

          <dl>
            <dt>Media ID</dt>
            <dd>{result.asset.id}</dd>

            <dt>Content type</dt>
            <dd>{result.asset.contentType}</dd>

            <dt>Size</dt>
            <dd>
              {(result.asset.size / 1024).toFixed(1)} KB
            </dd>
          </dl>
        </section>
      )}
    </Card>
  );
}

import {
  useEffect,
  useRef,
  useState,
} from 'react';

import type { FormEvent } from 'react';

import {
  createPostSchema,
  createStorySchema,
  signMediaSchema,
} from '@s3t/shared';

import type {
  FeedDelta,
  Storyline,
} from '@s3t/shared';

import Card from '../../../components/ui/Card';

import Button from '../../../components/ui/Button';

import ImageUpload from '../../media/ImageUpload';

import { useOffline } from '../../offline/offline.context';

import styles from './SocialFeed.module.css';

interface EvidenceUploadFormProps {
  onDelta: (delta: FeedDelta) => void;
  storyline?: Storyline;
  matchId?: string;
}

export default function EvidenceUploadForm({
  onDelta: _onDelta,
  storyline = 'JUSTICE',
  matchId,
}: EvidenceUploadFormProps) {
  const queue = useOffline();
  const [kind, setKind] =
    useState<'post' | 'story'>(
      storyline === 'FOOTBALL' ? 'story' : 'post',
    );

  const [text, setText] = useState('');

  const [mediaIds, setMediaIds] =
    useState<string[]>([]);
  const [attachments, setAttachments] = useState<{ id: string; file: File }[]>([]);

  const [pending, setPending] = useState(false);

  const [message, setMessage] = useState('');

  const [error, setError] = useState('');

  const requestRef =
    useRef<AbortController | null>(null);

  const limit = kind === 'post' ? 4 : 1;

  useEffect(() => {
    return () => requestRef.current?.abort();
  }, []);

  async function handlePublish(
    event: FormEvent<HTMLFormElement>,
  ): Promise<void> {
    event.preventDefault();

    if (requestRef.current) {
      return;
    }

    setError('');
    setMessage('');

    const controller = new AbortController();

    requestRef.current = controller;

    setPending(true);

    try {
      if (!queue) throw new Error('Sign in to submit evidence.');
      const clientRequestId = crypto.randomUUID();
      const base = { clientRequestId, ownerId: queue.ownerId, createdAt: Date.now(), attempts: 0, status: 'PENDING' as const, attachments: attachments.filter(item => mediaIds.includes(item.id)) };
      if (kind === 'story') {
        const payload = createStorySchema.parse({ clientRequestId, caption: text, mediaId: mediaIds[0], storyline, ...(matchId ? { matchId } : {}) });
        await queue.submit({ ...base, kind: 'STORY_CREATE', payload });
      } else {
        const payload = createPostSchema.parse({ clientRequestId, text, mediaIds });
        await queue.submit({ ...base, kind: 'POST_CREATE', payload });
      }
      if (controller.signal.aborted) return;
      setText('');
      setMediaIds([]);
      setAttachments([]);
      setMessage('Submission queued for synchronization.');
    } catch (error: unknown) {
      if (!controller.signal.aborted) {
        setError(
          error instanceof Error
            ? error.message
            : 'Unable to publish content',
        );
      }
    } finally {
      if (requestRef.current === controller) {
        requestRef.current = null;
        setPending(false);
      }
    }
  }

  return (
    <Card
      aria-label={
        storyline === 'FOOTBALL'
          ? 'Fan reaction composer'
          : 'Evidence composer'
      }
    >
      <h2>
        {storyline === 'FOOTBALL'
          ? 'Submit post-match reaction'
          : 'Submit evidence'}
      </h2>

      {storyline === 'JUSTICE' && (
      <div className={styles.field}>
        <label htmlFor="evidence-kind">
          Content type
        </label>

        <select
          id="evidence-kind"
          value={kind}
          disabled={pending}
          onChange={(event) => {
            const next =
              event.target.value === 'story'
                ? 'story'
                : 'post';

            setKind(next);

            setMediaIds((current) =>
              current.slice(
                0,
                next === 'story' ? 1 : 4,
              ),
            );

            setText((current) =>
              current.slice(
                0,
                next === 'story' ? 200 : 1000,
              ),
            );
          }}
        >
          <option value="post">
            Evidence post
          </option>

          <option value="story">
            Incident Story
          </option>
        </select>
      </div>
      )}

      {!pending && mediaIds.length < limit && queue?.online !== false && (
        <ImageUpload
          key={kind}
          imageOnly
          onUploaded={(result) => {
            setMediaIds((current) =>
              [
                ...new Set([
                  ...current,
                  result.asset.id,
                ]),
              ].slice(0, limit),
            );
          }}
        />
      )}

      {!pending && mediaIds.length < limit && queue?.online === false && (
        <label>
          Attach an image for offline synchronization
          <input type="file" accept="image/jpeg,image/png,image/webp" onChange={event => {
            const file = event.currentTarget.files?.[0];
            if (!file) return;
            if (!signMediaSchema.safeParse({ contentType: file.type, size: file.size }).success) {
              setError('Select a JPEG, PNG or WebP image up to 5 MB.');
              return;
            }
            const id = crypto.randomUUID();
            setAttachments(current => [...current, { id, file }]);
            setMediaIds(current => [...current, id].slice(0, limit));
            event.currentTarget.value = '';
          }} />
        </label>
      )}
      <ul className={styles.attachments}>
        {mediaIds.map((id, index) => (
          <li key={id}>
            <span>
              {attachments.find(item => item.id === id)?.file.name ?? 'Verified image ' + (index + 1)}
            </span>

            <Button
              variant="ghost"
              disabled={pending}
              aria-label={`Remove image ${index + 1}`}
              onClick={() => {
                setAttachments(current => current.filter(item => item.id !== id));
                setMediaIds((current) =>
                  current.filter(
                    (item) => item !== id,
                  ),
                );
              }}
            >
              Remove
            </Button>
          </li>
        ))}
      </ul>

      <form
        className={styles.form}
        onSubmit={handlePublish}
      >
        <label htmlFor="evidence-text">
          {kind === 'post'
            ? 'Evidence description'
            : 'Story caption'}
        </label>

        <textarea
          id="evidence-text"
          rows={4}
          value={text}
          maxLength={kind === 'post' ? 1000 : 200}
          disabled={pending}
          onChange={(event) =>
            setText(event.target.value)
          }
        />

        <p role="status">
          {mediaIds.length}/{limit} images attached
        </p>

        {error && (
          <p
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
            ? 'Publishing...'
            : kind === 'post'
              ? 'Publish post'
              : 'Publish Story'}
        </Button>
      </form>
    </Card>
  );
}

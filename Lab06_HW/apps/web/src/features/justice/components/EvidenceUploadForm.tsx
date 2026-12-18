import {
  useEffect,
  useRef,
  useState,
} from 'react';

import type { FormEvent } from 'react';

import {
  createPostSchema,
  createStorySchema,
} from '@s3t/shared';

import type {
  FeedDelta,
  Storyline,
} from '@s3t/shared';

import Card from '../../../components/ui/Card';

import Button from '../../../components/ui/Button';

import ImageUpload from '../../media/ImageUpload';

import {
  publishPost,
  publishStory,
} from '../feed.service';

import styles from './SocialFeed.module.css';

interface EvidenceUploadFormProps {
  onDelta: (delta: FeedDelta) => void;
  storyline?: Storyline;
  matchId?: string;
}

export default function EvidenceUploadForm({
  onDelta,
  storyline = 'JUSTICE',
  matchId,
}: EvidenceUploadFormProps) {
  const [kind, setKind] =
    useState<'post' | 'story'>(
      storyline === 'FOOTBALL' ? 'story' : 'post',
    );

  const [text, setText] = useState('');

  const [mediaIds, setMediaIds] =
    useState<string[]>([]);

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
      if (kind === 'story') {
        const input = createStorySchema.safeParse({
          caption: text,
          mediaId: mediaIds[0],
          storyline,
          ...(matchId ? { matchId } : {}),
        });

        if (!input.success) {
          throw new Error(
            'Attach one verified image for your Story.',
          );
        }

        const story = await publishStory(
          input.data,
          controller.signal,
        );

        if (controller.signal.aborted) {
          return;
        }

        onDelta({
          type: 'story.upsert',
          story,
        });
      } else {
        const input = createPostSchema.safeParse({
          text,
          mediaIds,
        });

        if (!input.success) {
          throw new Error(
            'Enter evidence text or attach an image.',
          );
        }

        const result = await publishPost(
          input.data,
          controller.signal,
        );

        if (controller.signal.aborted) {
          return;
        }

        onDelta({
          type: 'post.upsert',
          post: result.post,
        });

        onDelta({
          type: 'viewer.upsert',
          viewer: result.viewer,
        });
      }

      setText('');
      setMediaIds([]);
      setMessage('Published successfully.');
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

      {!pending && mediaIds.length < limit && (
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

      <ul className={styles.attachments}>
        {mediaIds.map((id, index) => (
          <li key={id}>
            <span>
              Verified image {index + 1}
            </span>

            <Button
              variant="ghost"
              disabled={pending}
              aria-label={`Remove image ${index + 1}`}
              onClick={() => {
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

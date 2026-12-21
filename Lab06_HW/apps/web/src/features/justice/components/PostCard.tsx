import {
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  ThumbsUp,
  ShieldCheck,
  Share2,
} from 'lucide-react';

import type {
  PublicPost,
  ViewerReaction,
  FeedDelta,
  ReactionInput,
} from '@s3t/shared';

import Button from '../../../components/ui/Button';

import Card from '../../../components/ui/Card';

import PublishedImage from './PublishedImage';

import { reactToPost, getViewerReaction } from '../feed.service';

import styles from './SocialFeed.module.css';
import { useOffline } from '../../offline/offline.context';

interface PostCardProps {
  post: PublicPost;

  viewer: ViewerReaction | undefined;

  canReact: boolean;

  onDelta: (delta: FeedDelta) => void;
}

export default function PostCard({
  post,
  viewer,
  canReact,
  onDelta,
}: PostCardProps) {
  const [pending, setPending] = useState(false);

  const [message, setMessage] = useState('');

  const [error, setError] = useState('');

  const [shareLink, setShareLink] = useState('');

  const requestRef =
    useRef<AbortController | null>(null);

  const queue = useOffline();
  const pendingLike = queue?.items.find(item => item.kind === 'POST_LIKE' && item.postId === post.id && item.status !== 'FAILED');
  const serverLiked = viewer?.liked ?? false;
  const liked = pendingLike?.kind === 'POST_LIKE' ? pendingLike.payload.liked : serverLiked;
  const likeCount = Math.max(0, post.likeCount + Number(liked) - Number(serverLiked));

  const verified = viewer?.verified ?? false;

  useEffect(() => {
    return () => requestRef.current?.abort();
  }, []);

  useEffect(() => {
    if (!canReact || viewer) {
      return;
    }

    const controller = new AbortController();

    void getViewerReaction(
      post.id,
      controller.signal,
    )
      .then((reaction) => {
        if (!controller.signal.aborted) {
          onDelta({
            type: 'viewer.upsert',
            viewer: reaction,
          });
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setError(
            'Unable to load your reaction state.',
          );
        }
      });

    return () => controller.abort();
  }, [canReact, viewer, post.id, onDelta]);

  async function react(
    input: ReactionInput,
  ): Promise<void> {
    if (!canReact || requestRef.current) {
      return;
    }

    const controller = new AbortController();

    requestRef.current = controller;

    setPending(true);
    setError('');

    try {
      if (input.kind === 'like') {
        if (!queue || pendingLike) return;
        const clientRequestId = crypto.randomUUID();
        await queue.submit({
          clientRequestId, ownerId: queue.ownerId, kind: 'POST_LIKE', postId: post.id,
          payload: { clientRequestId, liked: input.active }, createdAt: Date.now(), attempts: 0, status: 'PENDING',
        });
        return;
      }
      const result = await reactToPost(
        post.id,
        input,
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
    } catch {
      if (!controller.signal.aborted) {
        setError(
          'Unable to update your reaction.',
        );
      }
    } finally {
      if (requestRef.current === controller) {
        requestRef.current = null;
        setPending(false);
      }
    }
  }

  async function share(): Promise<void> {
    const url = new URL(
      '/justice',
      window.location.origin,
    );

    url.searchParams.set('post', post.id);

    url.hash = `post-${post.id}`;

    try {
      await navigator.clipboard.writeText(
        url.toString(),
      );

      setMessage('Post link copied.');
    } catch {
      setShareLink(url.toString());

      setMessage(
        'Clipboard unavailable. Use the share link below.',
      );
    }
  }

  return (
    <article
      id={`post-${post.id}`}
      className={styles.post}
      aria-label={`Evidence post by ${post.author}`}
    >
      <Card>
        <header className={styles.postHeader}>
          <div>
            <h3>{post.author}</h3>

            <time dateTime={post.createdAt}>
              {new Date(post.createdAt)
                .toLocaleString()}
            </time>
          </div>

          <span className={styles.badge}>
            Community submission
          </span>
        </header>

        {post.text && (
          <p className={styles.postText}>
            {post.text}
          </p>
        )}

        {post.mediaIds.length > 0 && (
          <div className={styles.mediaGrid}>
            {post.mediaIds.map((id, index) => (
              <PublishedImage
                key={id}
                id={id}
                alt={`Submitted evidence image ${index + 1}`}
              />
            ))}
          </div>
        )}

        <div className={styles.actions}>
          <Button
            variant={liked ? 'primary' : 'ghost'}
            disabled={!canReact || !viewer || pending || Boolean(pendingLike) || !queue}
            aria-label="Like post"
            aria-pressed={liked}
            onClick={() => {
              void react({
                kind: 'like',
                active: !liked,
              });
            }}
          >
            <ThumbsUp
              size={18}
              aria-hidden="true"
            />

            Like ({likeCount})
          </Button>

          <Button
            variant={verified ? 'primary' : 'ghost'}
            disabled={!canReact || !viewer || pending}
            aria-label="Verify post"
            aria-pressed={verified}
            onClick={() => {
              void react({
                kind: 'verify',
                active: !verified,
              });
            }}
          >
            <ShieldCheck
              size={18}
              aria-hidden="true"
            />

            Verify ({post.verifyCount})
          </Button>

          <Button
            variant="ghost"
            onClick={() => {
              void share();
            }}
          >
            <Share2
              size={18}
              aria-hidden="true"
            />

            Share
          </Button>
        </div>

        {message && (
          <p role="status">{message}</p>
        )}

        {shareLink && (
          <a
            className={styles.shareLink}
            href={shareLink}
          >
            Open shared post
          </a>
        )}

        {error && (
          <p
            role="alert"
            className={styles.error}
          >
            {error}
          </p>
        )}
      </Card>
    </article>
  );
}

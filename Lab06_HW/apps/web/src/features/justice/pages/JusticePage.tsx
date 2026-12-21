import {
  useEffect,
  useRef,
} from 'react';

import {
  Link,
  useSearchParams,
} from 'react-router-dom';

import { postIdSchema } from '@s3t/shared';

import PageHeader from '../../../components/ui/PageHeader';

import {
  LoadingState,
  ErrorState,
} from '../../../components/ui/Feedback';

import { useAuth } from '../../auth/auth.context';

import { useFeed } from '../../../hooks/useFeed';

import StoriesCarousel from '../components/StoriesCarousel';

import EvidenceUploadForm from '../components/EvidenceUploadForm';

import PostStream from '../components/PostStream';

import styles from '../components/SocialFeed.module.css';

interface FeedWorkspaceProps {
  ownerId: string | null;
  focusId: string | undefined;
}

function FeedWorkspace({
  ownerId,
  focusId,
}: FeedWorkspaceProps) {
  const {
    state,
    live,
    apply,
    retry,
  } = useFeed(ownerId, focusId);

  const scrolled = useRef(false);

  const focusExists = Boolean(
    focusId &&
    state.posts.some(
      (post) => post.id === focusId,
    ),
  );

  useEffect(() => {
    if (
      state.ready &&
      focusExists &&
      focusId &&
      !scrolled.current
    ) {
      const target = document.getElementById(
        `post-${focusId}`,
      );

      if (target) {
        target.scrollIntoView({
          behavior: 'auto',
        });

        scrolled.current = true;
      }
    }
  }, [state.ready, focusExists, focusId]);

  return (
    <div className={styles.workspace}>
      <p
        role="status"
        className={
          live
            ? styles.live
            : styles.offline
        }
      >
        {live
          ? 'Live updates connected'
          : 'Real-time updates unavailable'}
      </p>

      {!state.ready && !state.error && (
        <LoadingState
          message="Loading evidence feed..."
        />
      )}

      {state.error && (
        <ErrorState
          title="Feed unavailable"
          message={state.error}
          onRetry={retry}
        />
      )}

      {state.ready && (
        <>
          <StoriesCarousel
            stories={state.stories.filter(
              (story) => story.storyline === 'JUSTICE',
            )}
          />

          {ownerId ? (
            <EvidenceUploadForm
              onDelta={apply}
            />
          ) : (
            <Link
              className={styles.shareLink}
              to="/login"
            >
              Sign in to submit evidence
            </Link>
          )}

          {focusId && !focusExists && (
            <p role="status">
              Shared post is unavailable.
            </p>
          )}

          <PostStream
            posts={state.posts}
            viewer={state.viewer}
            canReact={Boolean(ownerId)}
            onDelta={apply}
          />
        </>
      )}
    </div>
  );
}

import AppealDraftForm from '../../webmcp/AppealDraftForm';
import { PetitionCard } from '../../civic/components/PetitionCard';

export default function JusticePage() {
  const auth = useAuth();

  const [parameters] = useSearchParams();

  const focus = postIdSchema.safeParse(
    parameters.get('post'),
  );

  const focusId = focus.success
    ? focus.data
    : undefined;

  const ownerId =
    auth.status === 'authenticated'
      ? auth.user.id
      : null;

  return (
    <>
      <PageHeader
        eyebrow="Justice Hub"
        title="Evidence Feed"
        description="#JusticeForHimassTanVuu — Community submissions and incident Stories."
      />

      <PetitionCard />
      {ownerId && <AppealDraftForm key={ownerId} />}

      {auth.status === 'loading' ? (
        <LoadingState />
      ) : (
        <FeedWorkspace
          key={`${ownerId ?? 'guest'}:${focusId ?? ''}`}
          ownerId={ownerId}
          focusId={focusId}
        />
      )}
    </>
  );
}

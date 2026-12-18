import type {
  PublicPost,
  ViewerReaction,
  FeedDelta,
} from '@s3t/shared';

import { EmptyState } from '../../../components/ui/Feedback';

import PostCard from './PostCard';

import styles from './SocialFeed.module.css';

interface PostStreamProps {
  posts: PublicPost[];

  viewer: ViewerReaction[];

  canReact: boolean;

  onDelta: (delta: FeedDelta) => void;
}

export default function PostStream({
  posts,
  viewer,
  canReact,
  onDelta,
}: PostStreamProps) {
  const reactions = new Map(
    viewer.map((item) => [
      item.postId,
      item,
    ]),
  );

  return (
    <section aria-labelledby="newsfeed-title">
      <h2 id="newsfeed-title">
        Newsfeed
      </h2>

      {posts.length === 0 ? (
        <EmptyState
          title="No evidence posts yet"
          description="Community submissions will appear here."
        />
      ) : (
        <div className={styles.stream}>
          {posts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              viewer={reactions.get(post.id)}
              canReact={canReact}
              onDelta={onDelta}
            />
          ))}
        </div>
      )}
    </section>
  );
}

import PostCard from "./PostCard";

import type {
  Post,
} from "../types/post.types";

import styles from "../styles/Feed.module.css";

interface PostStreamProps {
  posts: Post[];
  loading: boolean;
  error: string | null;
  authenticated: boolean;
  canVerify: boolean;
}

export default function PostStream({
  posts,
  loading,
  error,
  authenticated,
  canVerify,
}: PostStreamProps) {
  return (
    <section
      className={styles.stream}
      aria-label="Community evidence posts"
      aria-busy={loading}
    >
      {loading && (
        <p role="status">
          Loading evidence posts...
        </p>
      )}

      {error && (
        <p
          role="alert"
          className={styles.error}
        >
          {error}
        </p>
      )}

      {!loading &&
        !error &&
        posts.length === 0 && (
          <div className={styles.empty}>
            <h2>No evidence posts yet</h2>

            <p>
              New community evidence will appear here.
            </p>
          </div>
        )}

      {posts.map((post) => (
        <PostCard
          key={post._id}
          post={post}
          authenticated={authenticated}
          canVerify={canVerify}
        />
      ))}
    </section>
  );
}

import { useState } from "react";

import type { PostProps } from "../types/post.types";

import styles from "../styles/Feed.module.css";

export default function PostCard({
  post,
}: PostProps) {
  const [liked, setLiked] = useState(false);

  const [shareStatus, setShareStatus] =
    useState("");

  async function handleShare() {
    try {
      await navigator.clipboard.writeText(
        `${post.authorName}: ${post.caption}`
      );

      setShareStatus("Post text copied.");
    } catch {
      setShareStatus("Unable to copy post.");
    }
  }

  return (
    <article className={styles.post}>
      <header className={styles.postHeader}>
        <div
          className={styles.avatar}
          aria-hidden="true"
        >
          {post.authorName.charAt(0).toUpperCase()}
        </div>

        <div className={styles.author}>
          <h2>{post.authorName}</h2>

          <time dateTime={post.createdAt}>
            {new Date(
              post.createdAt
            ).toLocaleString()}
          </time>
        </div>
      </header>

      <p className={styles.caption}>
        {post.caption}
      </p>

      {post.mediaUrl && (
        <img
          className={styles.media}
          src={post.mediaUrl}
          alt="Media attached to the evidence report"
          loading="lazy"
        />
      )}

      <div className={styles.actions}>
        <button
          type="button"
          aria-pressed={liked}
          aria-label={
            liked ? "Unlike post" : "Like post"
          }
          className={
            liked ? styles.activeAction : ""
          }
          onClick={() =>
            setLiked((previous) => !previous)
          }
        >
          {liked ? "Liked" : "Like"}
        </button>

        <button
          type="button"
          onClick={handleShare}
          aria-label="Copy post text"
        >
          Share
        </button>
      </div>

      <p
        className={styles.status}
        role="status"
      >
        {shareStatus}
      </p>
    </article>
  );
}

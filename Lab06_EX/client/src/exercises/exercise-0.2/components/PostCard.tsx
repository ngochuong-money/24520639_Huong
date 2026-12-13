import { useId, useState } from "react";

import type {
  PostProps,
} from "../types/post.types";

import styles from "../styles/Feed.module.css";

export default function PostCard({
  post,
  authenticated,
  canVerify,
}: PostProps) {
  const verificationHintId = useId();

  const [liked, setLiked] = useState(false);

  const [shareStatus, setShareStatus] =
    useState("");

  async function handleShare() {
    try {
      const text =
        `${post.authorName}: ${post.caption}`;

      if (navigator.share) {
        await navigator.share({
          title: "Community Evidence",
          text,
        });

        setShareStatus("Evidence shared.");
      } else {
        await navigator.clipboard.writeText(text);

        setShareStatus("Evidence text copied.");
      }
    } catch (error) {
      if (
        error instanceof DOMException &&
        error.name === "AbortError"
      ) {
        return;
      }

      setShareStatus("Unable to share evidence.");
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
          alt="Attached community evidence"
          loading="lazy"
        />
      )}

      <div
        className={styles.verification}
        data-verified={post.verified}
      >
        {post.verified
          ? "Moderator verified"
          : "Pending verification"}
      </div>

      <div className={styles.actions}>
        <button
          type="button"
          disabled={!authenticated}
          aria-pressed={authenticated && liked}
          aria-label={`${authenticated && liked ? "Unlike" : "Like"} evidence by ${post.authorName}`}
          className={
            authenticated && liked
              ? styles.activeAction
              : ""
          }
          onClick={() => {
            if (!authenticated) return;

            setLiked((previous) => !previous);
          }}
        >
          {authenticated && liked
            ? "Liked"
            : "Like"}
        </button>

        <button
          type="button"
          disabled
          aria-pressed={post.verified}
          aria-label={`Verify evidence by ${post.authorName}`}
          aria-describedby={verificationHintId}
        >
          {post.verified
            ? "Verified"
            : "Verify"}
        </button>

        <button
          type="button"
          aria-label={`Share evidence by ${post.authorName}`}
          onClick={handleShare}
        >
          Share
        </button>
      </div>

      <p
        id={verificationHintId}
        className={styles.status}
      >
        {canVerify
          ? "Moderator verification is not available yet."
          : "Only authorized moderators can verify evidence."}
      </p>

      <p
        role="status"
        className={styles.status}
      >
        {shareStatus}
      </p>
    </article>
  );
}

import { useEffect, useState } from "react";

import PostStream from "./components/PostStream";

import {
  usePusherDelta,
} from "./hooks/usePusherDelta";

import StoriesStrip from "../../sprints/sprint-1/components/StoriesStrip";

import EvidenceUploadForm from "../../sprints/sprint-1/components/EvidenceUploadForm";

import {
  canVerifyEvidence,
} from "../../sprints/sprint-1/utils/evidence.utils";

import type {
  Story,
} from "../../sprints/sprint-1/types/story.types";

import { useAuth } from "../exercise-0.1/hooks/useAuth";

import styles from "./styles/Feed.module.css";

const stories: Story[] = [
  {
    _id: "himass-dossier",
    title: "Himass",
    description: "Player incident dossier",
    category: "player",
    color: "blue",
  },
  {
    _id: "tanvuu-dossier",
    title: "TanVuu",
    description: "Player incident dossier",
    category: "player",
    color: "purple",
  },
  {
    _id: "community-evidence",
    title: "Community",
    description: "Evidence submissions",
    category: "community",
    color: "green",
  },
];

export default function FeedPage() {
  const { user } = useAuth();

  const [role, setRole] = useState<{
    uid: string;
    value: string | null;
  } | null>(null);

  const {
    posts,
    loading,
    error,
    connectionStatus,
  } = usePusherDelta();

  useEffect(() => {
    if (!user) return;

    const controller = new AbortController();

    void user
      .getIdTokenResult()
      .then((result) => {
        if (controller.signal.aborted) return;

        setRole({
          uid: user.uid,
          value:
            typeof result.claims.role === "string"
              ? result.claims.role
              : null,
        });
      })
      .catch(() => {
        if (controller.signal.aborted) return;

        setRole({
          uid: user.uid,
          value: null,
        });
      });

    return () => {
      controller.abort();
    };
  }, [user]);

  const authenticated = Boolean(user);

  const currentRole =
    user && role?.uid === user.uid
      ? role.value
      : null;

  const canVerify =
    authenticated &&
    canVerifyEvidence(currentRole);

  const connectionLabels = {
    connecting: "Connecting...",
    connected: "Live feed connected",
    disconnected: "Disconnected",
    unavailable: "Live updates unavailable",
  };

  return (
    <section className={styles.page}>
      <header className={styles.pageHeader}>
        <div>
          <p className={styles.eyebrow}>
            EVIDENCEHUB COMMUNITY
          </p>

          <h1>Social Evidence Feed</h1>

          <p className={styles.description}>
            #JusticeForHimassTanVuu
          </p>

          <p className={styles.description}>
            Community evidence, incident dossiers,
            and transparent moderator review.
          </p>
        </div>

        <div
          className={styles.connection}
          role="status"
          data-status={connectionStatus}
        >
          <span
            className={styles.indicator}
            aria-hidden="true"
          />

          {connectionLabels[connectionStatus]}
        </div>
      </header>

      <StoriesStrip stories={stories} />

      <EvidenceUploadForm
        key={`draft-${user?.uid ?? "guest"}`}
        authenticated={authenticated}
        authorName={
          user?.displayName ??
          user?.email ??
          null
        }
      />

      <div className={styles.summary}>
        <span>Community posts</span>

        <strong>{posts.length}</strong>
      </div>

      <PostStream
        key={`posts-${user?.uid ?? "guest"}`}
        posts={posts}
        loading={loading}
        error={error}
        authenticated={authenticated}
        canVerify={canVerify}
      />
    </section>
  );
}

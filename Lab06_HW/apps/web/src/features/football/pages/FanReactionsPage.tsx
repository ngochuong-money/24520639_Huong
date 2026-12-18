import { useState } from "react";
import { Link } from "react-router-dom";

import { sortMatches } from "@s3t/shared";

import { useAuth } from "../../auth/auth.context";

import { useFeed } from "../../../hooks/useFeed";

import EvidenceUploadForm from
  "../../justice/components/EvidenceUploadForm";

import StoriesCarousel from
  "../../justice/components/StoriesCarousel";

import { useFootball } from "../useFootball";

import styles from "../Football.module.css";

function FanReactionsWorkspace({
  ownerId,
}: {
  ownerId: string | null;
}) {
  const feed = useFeed(ownerId, undefined, "FOOTBALL");

  const football = useFootball();

  const [selected, setSelected] = useState("");

  const matches = sortMatches(
    football.state.matches,
  ).filter(
    match => match.status === "FINISHED",
  ).reverse();

  const matchId = matches.some(
    match => match.id === selected,
  )
    ? selected
    : matches[0]?.id;

  const stories = feed.state.stories.filter(
    story =>
      story.storyline === "FOOTBALL" &&
      story.matchId === matchId,
  );

  return (
    <section className={styles.page}>
      <h1>Post-match Fan Reactions</h1>

      {football.state.error && (
        <div role="alert">
          <p>{football.state.error}</p>

          <button type="button" onClick={football.retry}>
            Retry matches
          </button>
        </div>
      )}

      {feed.state.error && (
        <div role="alert">
          <p>{feed.state.error}</p>

          <button type="button" onClick={feed.retry}>
            Retry Stories
          </button>
        </div>
      )}

      {(!football.state.ready ||
        !feed.state.ready) &&
        !football.state.error &&
        !feed.state.error && (
          <p role="status">
            Loading fan reactions...
          </p>
        )}

      {football.state.ready && (
        <label className={styles.season}>
          Completed match

          <select
            value={matchId ?? ""}
            onChange={event =>
              setSelected(event.target.value)
            }
          >
            {!matchId && (
              <option value="">
                No completed matches
              </option>
            )}

            {matches.map(match => (
              <option
                key={match.id}
                value={match.id}
              >
                {match.opponent}
                {" — "}
                {new Date(
                  match.playedAt,
                ).toLocaleDateString()}
              </option>
            ))}
          </select>
        </label>
      )}

      {feed.state.ready && matchId && (
        <>
          <StoriesCarousel
            stories={stories}
            title="Fan Reaction Stories"
          />

          {ownerId ? (
            <EvidenceUploadForm
              key={matchId}
              storyline="FOOTBALL"
              matchId={matchId}
              onDelta={feed.apply}
            />
          ) : (
            <Link to="/login">
              Sign in to submit a fan reaction
            </Link>
          )}
        </>
      )}
    </section>
  );
}

export default function FanReactionsPage() {
  const auth = useAuth();

  if (auth.status === "loading") {
    return <p role="status">Loading session...</p>;
  }

  const ownerId =
    auth.status === "authenticated"
      ? auth.user.id
      : null;

  return (
    <FanReactionsWorkspace
      key={ownerId ?? "guest"}
      ownerId={ownerId}
    />
  );
}

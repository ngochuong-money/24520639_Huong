import {
  getMatchResult,
  sortMatches,
  type Match,
} from "@s3t/shared";

import styles from "../Football.module.css";

interface Props {
  matches: Match[];
}

export default function MatchResults({
  matches,
}: Props) {
  const ordered = sortMatches(matches).reverse();

  return (
    <section aria-labelledby="match-results-title">
      <h2 id="match-results-title">
        Match results
      </h2>

      {ordered.length === 0 && (
        <p role="status">
          No match results available.
        </p>
      )}

      <div className={styles.matchList}>
        {ordered.map(match => {
          const result = getMatchResult(match);

          return (
            <article
              key={match.id}
              className={styles.match}
            >
              <div>
                <time dateTime={match.playedAt}>
                  {new Date(
                    match.playedAt,
                  ).toLocaleDateString()}
                </time>

                <h3>Man Dan FC vs {match.opponent}</h3>
              </div>

              <strong className={styles.score}>
                {result === null
                  ? "Scheduled"
                  : `${match.goalsFor} – ${match.goalsAgainst}`}
              </strong>

              {result && (
                <span
                  className={styles.result}
                  data-result={result}
                >
                  {result === "W"
                    ? "Win"
                    : result === "D"
                      ? "Draw"
                      : "Loss"}
                </span>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}

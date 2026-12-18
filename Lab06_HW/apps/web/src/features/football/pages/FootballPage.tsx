import { useState } from "react";
import { Link } from "react-router-dom";

import {
  calculateLosingStreak,
  getStandingSummary,
  getMatchResult,
  sortMatches,
} from "@s3t/shared";

import { useFootball } from "../useFootball";

import MatchResults from "../components/MatchResults";
import StandingsTable from "../components/StandingsTable";

import styles from "../Football.module.css";

export default function FootballPage() {
  const { state, live, retry } = useFootball();

  const [selectedSeason, setSelectedSeason] =
    useState("");

  const seasons = [
    ...new Set([
      ...state.matches.map(match => match.season),

      ...(state.standings
        ? [state.standings.current.season]
        : []),
    ]),
  ].sort().reverse();

  const season = seasons.includes(selectedSeason)
    ? selectedSeason
    : state.standings?.current.season ??
      seasons[0] ??
      "";

  const matches = state.matches.filter(
    match => match.season === season,
  );

  const standings =
    state.standings?.current.season === season
      ? state.standings
      : null;

  const streak = calculateLosingStreak(matches);

  const summary = getStandingSummary(
    standings?.current ?? null,
    standings?.previous ?? null,
  );

  const recent = sortMatches(matches)
    .filter(match => match.status === "FINISHED")
    .slice(-5);

  return (
    <section className={styles.page}>
      <header>
        <h1>Man Dan FC Crisis Tracker</h1>

        <p role="status">
          {live
            ? "Live synchronization connected"
            : "Live updates unavailable"}
        </p>
      </header>

      {state.loading && !state.ready && (
        <p role="status">Loading dashboard...</p>
      )}

      {state.error && (
        <div role="alert">
          <p>{state.error}</p>

          <button type="button" onClick={retry}>
            Retry
          </button>
        </div>
      )}

      {state.ready && (
        <>
          <label className={styles.season}>
            Season

            <select
              value={season}
              onChange={event =>
                setSelectedSeason(event.target.value)
              }
            >
              {seasons.map(item => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>

          <div className={styles.metrics}>
            <article className={styles.card}>
              <h2>Current losing streak</h2>

              <strong className={styles.metric}>
                {recent.length > 0 ? streak : "—"}
              </strong>

              <p>Consecutive defeats</p>
            </article>

            <article className={styles.card}>
              <h2>League position</h2>

              <strong className={styles.metric}>
                {summary.position ?? "—"}
                {" / "}
                {summary.totalTeams ?? "—"}
              </strong>

              <p>
                {summary.secondFromBottom === null
                  ? "Insufficient standings data"
                  : summary.secondFromBottom
                    ? "Second from bottom"
                    : "Not second from bottom"}
              </p>
            </article>

            <article className={styles.card}>
              <h2>Standings change</h2>

              <strong className={styles.metric}>
                {summary.delta === null
                  ? "—"
                  : summary.delta > 0
                    ? `+${summary.delta}`
                    : summary.delta}
              </strong>

              <p>Compared with previous snapshot</p>
            </article>
          </div>

          <section className={styles.card}>
            <h2>Last five results</h2>

            <div className={styles.formGuide}>
              {recent.map(match => {
                const result = getMatchResult(match);

                return (
                  <span
                    key={match.id}
                    className={styles.result}
                    data-result={result}
                    aria-label={
                      `${match.opponent}: ${
                        result === "W"
                          ? "Win"
                          : result === "D"
                            ? "Draw"
                            : "Loss"
                      }`
                    }
                  >
                    {result}
                  </span>
                );
              })}
            </div>
          </section>

          <MatchResults matches={matches} />

          <StandingsTable standings={standings} />

          <Link to="/football/reactions">
            Explore post-match fan reactions
          </Link>
        </>
      )}
    </section>
  );
}

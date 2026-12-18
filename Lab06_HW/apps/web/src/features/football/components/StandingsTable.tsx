import {
  TEAM_ID,
  type StandingsState,
} from "@s3t/shared";

import styles from "../Football.module.css";

export default function StandingsTable({
  standings,
}: {
  standings: StandingsState | null;
}) {
  if (!standings) {
    return (
      <p role="status">
        Standings are not available.
      </p>
    );
  }

  const { current, previous } = standings;

  const rows = [...current.rows].sort(
    (a, b) => a.position - b.position,
  );

  const comparable =
    previous?.season === current.season &&
    previous.expectedTeams === current.expectedTeams &&
    previous.rows.length === previous.expectedTeams &&
    current.rows.length === current.expectedTeams;

  return (
    <section aria-labelledby="standings-title">
      <h2 id="standings-title">
        League standings
      </h2>

      {rows.length < current.expectedTeams && (
        <p role="status">
          Incomplete standings data.
        </p>
      )}

      <div
        className={styles.tableWrapper}
        role="region"
        aria-label="Scrollable league standings"
        tabIndex={0}
      >
        <table className={styles.table}>
          <caption>
            Season {current.season}
          </caption>

          <thead>
            <tr>
              <th scope="col">Pos</th>
              <th scope="col">Team</th>
              <th scope="col">Played</th>
              <th scope="col">Pts</th>
              <th scope="col">Change</th>
            </tr>
          </thead>

          <tbody>
            {rows.map(row => {
              const old = comparable
                ? previous?.rows.find(
                    item => item.teamId === row.teamId,
                  )
                : undefined;

              const delta = old
                ? old.position - row.position
                : null;

              return (
                <tr
                  key={row.teamId}
                  data-highlight={
                    row.teamId === TEAM_ID
                  }
                >
                  <td>{row.position}</td>

                  <th scope="row">
                    {row.teamName}
                  </th>

                  <td>{row.played}</td>
                  <td>{row.points}</td>

                  <td>
                    {delta === null
                      ? "—"
                      : delta > 0
                        ? `↑ ${delta}`
                        : delta < 0
                          ? `↓ ${Math.abs(delta)}`
                          : "0"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

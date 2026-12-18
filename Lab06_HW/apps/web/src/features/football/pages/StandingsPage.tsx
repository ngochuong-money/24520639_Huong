import { useFootball } from "../useFootball";
import StandingsTable from "../components/StandingsTable";
import styles from "../Football.module.css";

function StandingsPageContent() {
  const { state, retry } = useFootball();

  if (state.error) {
    return (
      <div role="alert">
        <p>{state.error}</p>
        <button type="button" onClick={retry}>Retry</button>
      </div>
    );
  }

  if (!state.ready) {
    return <p role="status">Loading standings...</p>;
  }

  return <StandingsTable standings={state.standings} />;
}

export default function StandingsPage() {
  return (
    <section className={styles.page}>
      <h1>League Standings</h1>
      <StandingsPageContent />
    </section>
  );
}

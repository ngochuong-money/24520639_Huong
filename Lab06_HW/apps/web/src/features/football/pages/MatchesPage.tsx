import { useFootball } from "../useFootball";
import MatchResults from "../components/MatchResults";
import styles from "../Football.module.css";

function MatchesPageContent() {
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
    return <p role="status">Loading matches...</p>;
  }

  return <MatchResults matches={state.matches} />;
}

export default function MatchesPage() {
  return (
    <section className={styles.page}>
      <h1>Match Results</h1>
      <MatchesPageContent />
    </section>
  );
}

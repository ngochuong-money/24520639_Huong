import { ReelPlayer } from "../components/ReelPlayer";
import { getReels } from "../civic.service";
import { useCivicResource } from "../useCivicResource";
import styles from "../Civic.module.css";

export default function ReelsPage() {
  const { data, loading, error, retry } =
    useCivicResource(getReels);

  return (
    <section className={styles.page}>
      <h1>Handcam POV Reels</h1>

      {loading && <p role="status">Loading reels...</p>}

      {error && (
        <div role="alert">
          <p>{error}</p>
          <button type="button" onClick={retry}>Retry</button>
        </div>
      )}

      {data?.length === 0 && (
        <p>No reels have been published.</p>
      )}

      <div className={styles.reelList}>
        {data?.map((reel) => (
          <ReelPlayer key={reel.id} reel={reel} />
        ))}
      </div>
    </section>
  );
}

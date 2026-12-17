import { useHealth } from '../hooks/useHealth';

export default function HomePage() {
  const health = useHealth();

  return (
    <section
      className="home-container"
      aria-labelledby="home-title"
    >
      <div className="hero">
        <p className="eyebrow">
          Lab 6 Capstone Project
        </p>

        <h1 id="home-title">
          S3T Pulse
        </h1>

        <p className="hero-description">
          Verified Civic &amp; Media Hub
        </p>

        <p>
          One integrated platform for civic evidence,
          media sharing, real-time community updates,
          and developer AI assistance.
        </p>
      </div>

      <section
        className="tracks"
        aria-label="Platform storylines"
      >
        <article className="feature-card">
          <p className="eyebrow">Track A</p>

          <h2>Justice Hub</h2>

          <p>
            Social evidence, media stories,
            dossiers, and community participation.
          </p>
        </article>

        <article className="feature-card">
          <p className="eyebrow">Track B</p>

          <h2>Man Dan FC</h2>

          <p>
            Match results, losing streaks,
            standings, and fan reactions.
          </p>
        </article>
      </section>

      <section
        className="status-card"
        aria-labelledby="status-title"
      >
        <h2 id="status-title">
          System status
        </h2>

        <div role="status" aria-live="polite">
          {health.status === 'loading' && (
            <p>Connecting to API...</p>
          )}

          {health.status === 'success' && (
            <p className="status-success">
              API connected
            </p>
          )}

          {health.status === 'error' && (
            <p className="status-error">
              {health.message}
            </p>
          )}
        </div>
      </section>
    </section>
  );
}

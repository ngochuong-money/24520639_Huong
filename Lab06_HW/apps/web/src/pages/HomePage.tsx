import { Link } from 'react-router-dom';

import {
  Activity,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';

import Card from '../components/ui/Card';

import PageHeader from
  '../components/ui/PageHeader';

import {
  LoadingState,
  ErrorState,
} from '../components/ui/Feedback';

import { useHealth } from '../hooks/useHealth';

import styles from '../styles/Page.module.css';

const storylines = [
  {
    id: 'justice',
    title: 'Justice Hub',
    eyebrow: 'Track A',
    description:
      'Social evidence, Handcam Reels, community dossiers, and verified media.',
    path: '/justice',
    action: 'Explore Justice Hub',
    icon: ShieldCheck,
  },
  {
    id: 'football',
    title: 'Man Dan FC',
    eyebrow: 'Track B',
    description:
      'Match results, losing streaks, league standings, and fan reactions.',
    path: '/football',
    action: 'Explore Man Dan FC',
    icon: Activity,
  },
];

export default function HomePage() {
  const { state, retry } = useHealth();

  const connected = state.status === 'success';

  return (
    <>
      <PageHeader
        eyebrow="S3T Pulse Workspace"
        title="Platform overview"
        description="Two storylines. One integrated platform for civic evidence, media, and real-time community engagement."
      />

      <div className={styles.grid}>
        {storylines.map((storyline) => {
          const Icon = storyline.icon;

          return (
            <Card
              key={storyline.id}
              className={styles.featureCard ?? ''}
              aria-label={storyline.title}
            >
              <div className={styles.featureIcon}>
                <Icon
                  size={28}
                  aria-hidden="true"
                />
              </div>

              <p className={styles.eyebrow}>
                {storyline.eyebrow}
              </p>

              <h2>{storyline.title}</h2>

              <p className={styles.description}>
                {storyline.description}
              </p>

              <Link
                to={storyline.path}
                className={styles.actionLink}
              >
                {storyline.action}

                <ArrowRight
                  size={18}
                  aria-hidden="true"
                />
              </Link>
            </Card>
          );
        })}
      </div>

      <Card
        className={styles.statusCard ?? ''}
        aria-labelledby="system-status-title"
      >
        <h2 id="system-status-title">
          System status
        </h2>

        {state.status === 'loading' && (
          <LoadingState
            message="Connecting to API..."
          />
        )}

        {state.status === 'error' && (
          <ErrorState
            title="API connection unavailable"
            message={state.message}
            onRetry={retry}
          />
        )}

        {connected && (
          <div
            role="status"
            className={styles.success}
          >
            API connected
          </div>
        )}
      </Card>
    </>
  );
}

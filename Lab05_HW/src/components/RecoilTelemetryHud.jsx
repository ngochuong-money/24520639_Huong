import { memo } from 'react';
import { Activity } from 'lucide-react';

import {
  getSyncStatus,
  formatMetric,
} from '../utils/telemetry.js';

import styles from './RecoilTelemetryHud.module.css';

const RecoilTelemetryHud = memo(
  function RecoilTelemetryHud({ reel }) {
    const status = getSyncStatus(reel.syncOffsetMs);

    const verification =
      reel.verificationStatus ?? 'unverified';

    const metrics = [
      {
        label: 'Frame rate',
        value: formatMetric(reel.fps, ' FPS', 1),
      },
      {
        label: 'Vertical recoil',
        value: formatMetric(reel.verticalRecoilDeg, '°'),
      },
      {
        label: 'Sync offset',
        value: formatMetric(reel.syncOffsetMs, ' ms'),
      },
      {
        label: 'Regional variance',
        value: formatMetric(reel.regionalVariance, '°²'),
      },
    ];

    const ticker =
      `FPS: ${metrics[0].value} • ` +
      `RECOIL: ${metrics[1].value} • ` +
      `SYNC: ${metrics[2].value} • ` +
      `VARIANCE: ${metrics[3].value} • ` +
      `STATUS: ${status}`;

    return (
      <section
        className={styles.hud}
        aria-label="Recoil telemetry"
      >
        <header className={styles.header}>
          <div className={styles.heading}>
            <Activity size={18} aria-hidden="true" />
            <h3>Recoil telemetry</h3>
          </div>

          <span
            className={`${styles.status} ${styles[status]}`}
          >
            {status}
          </span>
        </header>

        <p className={styles.provenance}>
          Telemetry: {verification}
        </p>

        <dl className={styles.metrics}>
          {metrics.map((metric) => (
            <div
              key={metric.label}
              className={styles.metric}
            >
              <dt>{metric.label}</dt>
              <dd>{metric.value}</dd>
            </div>
          ))}
        </dl>

        {verification !== 'verified' && (
          <p className={styles.notice}>
            Measurements are not independently verified.
            Do not treat them as conclusive evidence.
          </p>
        )}

        <div
          className={styles.marquee}
          aria-hidden="true"
        >
          <div className={styles.track}>
            <span>{ticker}</span>
            <span>{ticker}</span>
          </div>
        </div>
      </section>
    );
  }
);

export default RecoilTelemetryHud;

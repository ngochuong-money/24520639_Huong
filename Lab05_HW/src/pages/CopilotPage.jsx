import useAppealConsent from '../hooks/useAppealConsent.js';
import AppealConsent from '../components/AppealConsent.jsx';
import AppealDraftForm from '../components/AppealDraftForm.jsx';
import {
  useEffect,
  useRef,
  useState,
} from 'react';

import {
  Activity,
  Bot,
  GitCompare,
  ShieldCheck,
} from 'lucide-react';

import useEvidenceMcp from
  '../hooks/useEvidenceMcp.js';

import {
  queryEvidenceTelemetry,
  compareBanTimeline,
} from '../services/evidenceToolkit.js';

import styles from './CopilotPage.module.css';

const API_URL =
  import.meta.env.VITE_API_URL ||
  'http://localhost:5000/api/v2';

const statusLabels = {
  checking: 'Checking WebMCP support...',
  ready: 'Native WebMCP ready',
  unsupported: 'Manual analysis mode',
  error: 'WebMCP unavailable — manual mode',
};

const tools = [
  {
    id: 'telemetry',
    title: 'Evidence Telemetry',
    description:
      'Inspect available technical measurements.',
    icon: Activity,
  },

  {
    id: 'timeline',
    title: 'Ban Timeline',
    description:
      'Compare recorded chronological events.',
    icon: GitCompare,
  },
];

function formatMetric(value, unit = '') {
  return value == null
    ? 'Unavailable'
    : `${value}${unit}`;
}

function TelemetryResult({ result }) {
  const { telemetry } = result;

  const metrics = [
    ['FPS', formatMetric(telemetry.fps)],

    [
      'Vertical recoil',
      formatMetric(
        telemetry.verticalRecoilDeg,
        '°'
      ),
    ],

    [
      'Sync offset',
      formatMetric(
        telemetry.syncOffsetMs,
        ' ms'
      ),
    ],

    [
      'Regional variance',
      formatMetric(
        telemetry.regionalVariance
      ),
    ],
  ];

  return (
    <>
      <p className={styles.verification}>
        Verification: {result.verificationStatus}
      </p>

      <dl className={styles.metrics}>
        {metrics.map(([label, value]) => (
          <div
            key={label}
            className={styles.metric}
          >
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}

function TimelineResult({ result }) {
  return (
    <>
      <p>
        Verification: {result.verificationStatus}. Evidence timestamp:{' '}
        {result.evidenceTimestamp ??
          'Unavailable'}
      </p>

      {result.comparison.length === 0 ? (
        <p>No timeline records available.</p>
      ) : (
        <ol className={styles.timeline}>
          {result.comparison.map((event) => (
            <li
              key={JSON.stringify([event.timestamp, event.title, event.description, event.sourceUrl])}
            >
              <strong>
                {event.title ?? 'Timeline event'}
              </strong>

              <p>
                {event.timestamp ??
                  'Timestamp unavailable'}
              </p>

              <p>
                Relationship: {event.relationship}
              </p>

              <p>
                Difference:{' '}
                {event.differenceMs == null
                  ? 'Unavailable'
                  : `${(
                      event.differenceMs / 60000
                    ).toFixed(2)} minutes`}
              </p>

              <a href={event.sourceUrl} target="_blank" rel="noreferrer">Event source</a>

              {event.description && (
                <p>{event.description}</p>
              )}

              <p>
                Source status:{' '}
                {result.verificationStatus}
              </p>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}

export default function CopilotPage() {
  const consent = useAppealConsent();
  const mcpStatus = useEvidenceMcp(consent.requestConsent);

  const [evidence, setEvidence] =
    useState([]);

  const [reelId, setReelId] =
    useState('');

  const [selectedTool, setSelectedTool] =
    useState('telemetry');

  const [loading, setLoading] =
    useState(true);

  const [pending, setPending] =
    useState(false);

  const [error, setError] =
    useState('');

  const [result, setResult] =
    useState(null);

  const requestRef = useRef(null);

  useEffect(() => {
    const controller =
      new AbortController();

    async function loadEvidence() {
      try {
        const response = await fetch(
          `${API_URL}/reels`,
          {
            signal: controller.signal,
          }
        );

        if (!response.ok) {
          throw new Error(
            'Unable to load evidence records.'
          );
        }

        const body = await response.json();

        if (
          !body.success ||
          !Array.isArray(body.data)
        ) {
          throw new Error(
            'Invalid evidence response.'
          );
        }

        const records = body.data.filter(
          (item) =>
            typeof item._id === 'string' &&
            /^[a-fA-F0-9]{24}$/.test(item._id)
        );

        if (!controller.signal.aborted) {
          setEvidence(records);

          setReelId(
            records[0]?._id ?? ''
          );
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(error.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadEvidence();

    return () => {
      controller.abort();
      requestRef.current?.abort();
    };
  }, []);

  function resetAnalysis() {
    requestRef.current?.abort();

    setPending(false);
    setResult(null);
    setError('');
  }

  function selectTool(toolId) {
    resetAnalysis();
    setSelectedTool(toolId);
  }

  async function analyze(event) {
    event.preventDefault();

    if (!reelId) return;

    requestRef.current?.abort();

    const controller =
      new AbortController();

    requestRef.current = controller;

    setPending(true);
    setError('');
    setResult(null);

    try {
      const operation =
        selectedTool === 'telemetry'
          ? queryEvidenceTelemetry
          : compareBanTimeline;

      const data = await operation(
        { reelId },
        { signal: controller.signal }
      );

      if (!controller.signal.aborted) {
        setResult({
          type: selectedTool,
          data,
        });
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        setError(error.message);
      }
    } finally {
      if (!controller.signal.aborted) {
        setPending(false);
      }
    }
  }

  return (
    <section
      className={styles.page}
      aria-labelledby="copilot-title"
    >
      {consent.pending && <AppealConsent payload={consent.pending} onApprove={consent.approve} onDeny={consent.deny} />}
      <header className={styles.header}>
        <Bot
          size={36}
          aria-hidden="true"
        />

        <div>
          <p className={styles.eyebrow}>
            Evidence intelligence toolkit
          </p>

          <h1 id="copilot-title">
            AI Copilot
          </h1>

          <p>
            Analyze evidence using read-only tools.
          </p>
        </div>
      </header>

      <p
        role="status"
        className={styles.status}
      >
        <ShieldCheck
          size={18}
          aria-hidden="true"
        />

        {statusLabels[mcpStatus]}
      </p>

      <div
        className={styles.toolGrid}
        role="group"
        aria-label="Evidence analysis tools"
      >
        {tools.map((tool) => {
          const Icon = tool.icon;

          return (
            <button
              key={tool.id}
              type="button"
              className={styles.toolCard}
              aria-pressed={
                selectedTool === tool.id
              }
              onClick={() =>
                selectTool(tool.id)
              }
            >
              <Icon
                size={26}
                aria-hidden="true"
              />

              <strong>{tool.title}</strong>

              <span>{tool.description}</span>

              <span className={styles.readOnly}>
                Read-only
              </span>
            </button>
          );
        })}
      </div>

      <form
        className={styles.form}
        onSubmit={analyze}
      >
        <label htmlFor="evidence-select">
          Select evidence
        </label>

        <select
          id="evidence-select"
          value={reelId}
          disabled={loading || !evidence.length}
          onChange={(event) => {
            resetAnalysis();
            setReelId(event.target.value);
          }}
          required
        >
          <option value="">
            {loading
              ? 'Loading evidence...'
              : 'Choose an evidence record'}
          </option>

          {evidence.map((item) => (
            <option
              key={item._id}
              value={item._id}
            >
              {item.playerTag} — {item.title}
            </option>
          ))}
        </select>

        {!loading && evidence.length === 0 && (
          <p>No evidence records available.</p>
        )}

        <button
          type="submit"
          className={styles.analyzeButton}
          disabled={
            loading || pending || !reelId
          }
        >
          {pending
            ? 'Analyzing...'
            : selectedTool === 'telemetry'
              ? 'Analyze telemetry'
              : 'Compare timeline'}
        </button>

        {pending && (
          <button
            type="button"
            className={styles.cancelButton}
            onClick={resetAnalysis}
          >
            Cancel analysis
          </button>
        )}
      </form>

      {error && (
        <p
          role="alert"
          className={styles.error}
        >
          {error}
        </p>
      )}

      <AppealDraftForm reelId={reelId} requestConsent={consent.requestConsent} />

      <section
        className={styles.results}
        aria-labelledby="result-title"
        aria-busy={pending}
      >
        <h2 id="result-title">
          Analysis results
        </h2>

        <p role="status">
          {pending
            ? 'Analysis in progress.'
            : result
              ? 'Analysis completed.'
              : 'No analysis result yet.'}
        </p>

        {result && (
          <>
            {result.type === 'telemetry' ? (
              <TelemetryResult
                result={result.data}
              />
            ) : (
              <TimelineResult
                result={result.data}
              />
            )}

            <h3>Data provenance</h3>

            <p>Measurement method: {result.data.provenance.measurementMethod}</p>
            <a href={result.data.provenance.sourceUrl} target="_blank" rel="noreferrer">
              Evidence source
            </a>

            <p className={styles.disclaimer}>
              {result.data.disclaimer}
            </p>
          </>
        )}
      </section>
    </section>
  );
}

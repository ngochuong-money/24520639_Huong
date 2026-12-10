import { useId } from 'react';

import {
  Film,
  SearchX,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

import {
  useEvidenceState,
  useEvidenceDispatch,
} from '../context/useAppContext.js';

import {
  deriveEvidencePage,
} from '../utils/evidencePagination.js';

import styles from './EvidenceGrid.module.css';
import EndorseButton from './EndorseButton.jsx';

function EvidenceCard({ reel }) {
  return (
    <article className={styles.card}>
      <div className={styles.thumbnail}>
        {reel.thumbnailUrl ? (
          <img
            src={reel.thumbnailUrl}
            alt=""
            loading="lazy"
            width="640"
            height="360"
          />
        ) : (
          <>
            <Film size={40} aria-hidden="true" />
            <span>{reel.videoUrl ? 'Video available in Reels' : 'Clip unavailable'}</span>
          </>
        )}
      </div>

      <div className={styles.cardBody}>
        <p className={styles.metadata}>
          {reel.playerTag} · {reel.stage}
        </p>

        <h2>{reel.title}</h2>

        <p className={styles.verification}>
          Telemetry: {reel.verificationStatus}
        </p>

        <dl className={styles.metrics}>
          <div>
            <dt>FPS</dt>
            <dd>{reel.fps ?? '—'}</dd>
          </div>

          <div>
            <dt>Recoil</dt>
            <dd>
              {reel.verticalRecoilDeg === null
                ? '—'
                : `${reel.verticalRecoilDeg}°`}
            </dd>
          </div>

          <div>
            <dt>Sync</dt>
            <dd>
              {reel.syncOffsetMs === null
                ? '—'
                : `${reel.syncOffsetMs} ms`}
            </dd>
          </div>
        </dl>
        <EndorseButton reelId={reel._id} endorsements={reel.endorsements ?? 0} />

        <a
          href={reel.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.sourceLink}
          aria-label={`View source for ${reel.title} (opens in a new tab)`}
        >
          View source
          <ExternalLink size={16} aria-hidden="true" />
        </a>
      </div>
    </article>
  );
}

export default function EvidenceGrid() {
  const id = useId();

  const state = useEvidenceState();
  const dispatch = useEvidenceDispatch();

  const {
    visibleItems,
    totalItems,
    totalPages,
    safePage,
  } = deriveEvidencePage(
    state.evidenceList,
    state.filterTag,
    state.filterStage,
    state.currentPage,
    state.pageSize
  );

  function resetFilters() {
    dispatch({
      type: 'SET_FILTER_TAG',
      payload: '',
    });

    dispatch({
      type: 'SET_FILTER_STAGE',
      payload: '',
    });
  }

  return (
    <section
      className={styles.wrapper}
      aria-label="Evidence collection"
    >
      <fieldset className={styles.filters}>
        <legend>Filter evidence</legend>

        <div className={styles.filterField}>
          <label htmlFor={`${id}-player`}>Player</label>

          <select
            id={`${id}-player`}
            value={state.filterTag}
            onChange={(event) =>
              dispatch({
                type: 'SET_FILTER_TAG',
                payload: event.target.value,
              })
            }
          >
            <option value="">All players</option>
            <option value="Himass">Himass</option>
            <option value="TanVuu">TanVuu</option>
          </select>
        </div>

        <div className={styles.filterField}>
          <label htmlFor={`${id}-stage`}>
            Tournament stage
          </label>

          <select
            id={`${id}-stage`}
            value={state.filterStage}
            onChange={(event) =>
              dispatch({
                type: 'SET_FILTER_STAGE',
                payload: event.target.value,
              })
            }
          >
            <option value="">All stages</option>
            <option value="Day 1">Day 1</option>
            <option value="Day 2">Day 2</option>
            <option value="Investigation">
              Investigation
            </option>
          </select>
        </div>

        <div className={styles.filterField}>
          <label htmlFor={`${id}-size`}>
            Items per page
          </label>

          <select
            id={`${id}-size`}
            value={state.pageSize}
            onChange={(event) =>
              dispatch({
                type: 'SET_PAGE_SIZE',
                payload: Number(event.target.value),
              })
            }
          >
            <option value={2}>2</option>
            <option value={6}>6</option>
            <option value={12}>12</option>
            <option value={24}>24</option>
          </select>
        </div>

        <button
          type="button"
          className={styles.button}
          onClick={resetFilters}
        >
          Reset filters
        </button>
      </fieldset>

      <p role="status" className={styles.resultCount}>
        {totalItems} evidence records found
      </p>

      {visibleItems.length === 0 ? (
        <section className={styles.empty}>
          <SearchX size={44} aria-hidden="true" />
          <h2>No evidence found</h2>
          <p>Try changing or resetting your filters.</p>
        </section>
      ) : (
        <ul className={styles.grid}>
          {visibleItems.map((reel) => (
            <li key={reel._id}>
              <EvidenceCard reel={reel} />
            </li>
          ))}
        </ul>
      )}

      {totalPages > 0 && (
        <nav
          className={styles.pagination}
          aria-label="Evidence pagination"
        >
          <button
            type="button"
            className={styles.button}
            disabled={safePage <= 1}
            onClick={() =>
              dispatch({
                type: 'SET_PAGE',
                payload: safePage - 1,
              })
            }
          >
            <ChevronLeft size={18} aria-hidden="true" />
            Previous
          </button>

          <span aria-live="polite">
            Page {safePage} of {totalPages}
          </span>

          <button
            type="button"
            className={styles.button}
            disabled={safePage >= totalPages}
            onClick={() =>
              dispatch({
                type: 'SET_PAGE',
                payload: safePage + 1,
              })
            }
          >
            Next
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </nav>
      )}
    </section>
  );
}

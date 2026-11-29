import { useId, useState } from 'react'
import { ArrowLeft, ArrowRight, FileVideo, RefreshCw } from 'lucide-react'
import styles from './EvidenceGrid.module.css'

export default function EvidenceGrid({
  clips = [],
  loading = false,
  error = '',
  onRetry,
}) {
  const pageSizeId = useId()
  const headingId = useId()
  const [requestedPage, setRequestedPage] = useState(1)
  const [pageSize, setPageSize] = useState(6)

  // Derived during render. No effect or redundant state.
  const totalPages = Math.max(1, Math.ceil(clips.length / pageSize))
  const page = Math.min(Math.max(1, requestedPage), totalPages)
  const start = (page - 1) * pageSize
  const visibleItems = clips.slice(start, start + pageSize)

  function handlePrevious() {
    setRequestedPage(Math.max(1, page - 1))
  }

  function handleNext() {
    setRequestedPage(Math.min(totalPages, page + 1))
  }

  function handlePageClick(event) {
    setRequestedPage(Number(event.currentTarget.value))
  }

  function handlePageSizeChange(event) {
    setPageSize(Number(event.target.value))
    setRequestedPage(1)
  }

  return (
    <section className={styles.archive} aria-labelledby={headingId}>
      <header className={styles.toolbar}>
        <h2 id={headingId}>Evidence archive</h2>

        <label className={styles.pageSize} htmlFor={pageSizeId}>
          Items per page
          <select
            id={pageSizeId}
            value={pageSize}
            onChange={handlePageSizeChange}
          >
            <option value="6">6</option>
            <option value="12">12</option>
          </select>
        </label>
      </header>

      {loading ? (
        <section aria-busy="true" aria-label="Evidence loading">
          <p role="status">Loading evidence…</p>
          <ul className={styles.grid} aria-hidden="true">
            {Array.from({ length: pageSize }, (_, index) => (
              <li key={`placeholder-${index}`} className={styles.skeleton} />
            ))}
          </ul>
        </section>
      ) : error ? (
        <section className={styles.state}>
          <h3>Evidence is unavailable</h3>
          <p role="alert">{error}</p>
          {onRetry && (
            <button type="button" className={styles.button} onClick={onRetry}>
              <RefreshCw size={17} aria-hidden="true" />
              Try again
            </button>
          )}
        </section>
      ) : clips.length === 0 ? (
        <section className={styles.state}>
          <FileVideo size={32} aria-hidden="true" />
          <h3>No evidence found</h3>
          <p>New evidence will appear here when available.</p>
        </section>
      ) : (
        <>
          <p className={styles.summary} role="status" aria-atomic="true">
            Showing {start + 1}–{Math.min(start + pageSize, clips.length)} of{' '}
            {clips.length} records · Page {page} of {totalPages}
          </p>

          <ul className={styles.grid}>
            {visibleItems.map((clip) => (
              <li key={clip._id}>
                <article className={styles.card}>
                  <header className={styles.preview}>
                    <FileVideo size={38} strokeWidth={1.5} aria-hidden="true" />
                    <span className={styles.badge}>{clip.type}</span>
                  </header>

                  <section className={styles.cardBody}>
                    <p className={styles.player}>{clip.player}</p>
                    <h3>{clip.title}</h3>
                    <p className={styles.description}>{clip.description}</p>
                    <p className={styles.demoLabel}>Demo record · {clip._id}</p>
                  </section>
                </article>
              </li>
            ))}
          </ul>

          <nav className={styles.pagination} aria-label="Evidence pages">
            <button
              type="button"
              className={styles.button}
              aria-label="Previous page"
              disabled={page === 1}
              onClick={handlePrevious}
            >
              <ArrowLeft size={18} aria-hidden="true" />
              <span>Previous</span>
            </button>

            <ol className={styles.pageNumbers}>
              {Array.from({ length: totalPages }, (_, index) => {
                const number = index + 1

                return (
                  <li key={number}>
                    <button
                      type="button"
                      className={styles.pageButton}
                      value={number}
                      aria-label={`Page ${number}`}
                      aria-current={page === number ? 'page' : undefined}
                      onClick={handlePageClick}
                    >
                      {number}
                    </button>
                  </li>
                )
              })}
            </ol>

            <button
              type="button"
              className={styles.button}
              aria-label="Next page"
              disabled={page === totalPages}
              onClick={handleNext}
            >
              <span>Next</span>
              <ArrowRight size={18} aria-hidden="true" />
            </button>
          </nav>
        </>
      )}
    </section>
  )
}

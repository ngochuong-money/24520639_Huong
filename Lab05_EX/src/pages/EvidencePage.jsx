import EvidenceGrid from '../components/EvidenceGrid.jsx'
import useEvidence from '../hooks/useEvidence.js'
import useEvidenceMcp from '../hooks/useEvidenceMcp.js'
import styles from '../components/Workspace.module.css'

export default function EvidencePage() {
  const { clips, loading, error, retry } = useEvidence()

  const registrationError = useEvidenceMcp({
    clips,
    loading,
    error,
  })

  return (
    <>
      <header className={styles.hero}>
        <p className={styles.eyebrow}>THE EVIDENCE ARCHIVE</p>
        <h1>Every perspective deserves context.</h1>
        <p className={styles.description}>
          Explore handcam, gameplay, and telemetry records.
          This archive currently contains clearly labeled demonstration data.
        </p>
      </header>

      {registrationError && (
        <p role="status" className={styles.description}>
          Assistant search is unavailable. You can still browse the archive.
        </p>
      )}

      <EvidenceGrid
        clips={clips}
        loading={loading}
        error={error}
        onRetry={retry}
      />
    </>
  )
}

import { useId, useState } from "react";

import type { FormEvent } from "react";
import type { User } from "firebase/auth";

import { postDraftSchema } from "../../../exercises/exercise-0.2/schemas/post.schema";

import type { Post } from "../../../exercises/exercise-0.2/types/post.types";

import ImageUpload from "../../sprint-2/components/ImageUpload";

import { useMediaUpload } from "../../sprint-2/hooks/useMediaUpload";

import { UPLOAD_LABELS } from "../../sprint-2/types/upload.types";

import styles from "../styles/SocialFeed.module.css";

import uploadStyles from "../../sprint-2/styles/ImageUpload.module.css";

interface EvidenceUploadFormProps {
  user: User | null;
  onPublished: (post: Post) => void;
}

export default function EvidenceUploadForm({
  user,
  onPublished,
}: EvidenceUploadFormProps) {
  const captionId = useId();
  const captionErrorId = useId();
  const statusId = useId();

  const [caption, setCaption] = useState("");
  const [captionError, setCaptionError] = useState("");
  const [file, setFile] = useState<File | null>(null);

  // One idempotency key per draft: Retry reuses it, so a post the server
  // saved before the response was lost is returned instead of duplicated.
  const [requestId, setRequestId] = useState(() => crypto.randomUUID());

  function startNewDraft() {
    setRequestId(crypto.randomUUID());
  }

  const { state, submit, cancel, reset, busy, canCancel } = useMediaUpload(user);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!user || busy) {
      return;
    }

    const draft = postDraftSchema.safeParse({ caption });

    if (!draft.success) {
      setCaptionError(draft.error.issues[0]?.message ?? "Invalid evidence caption.");
      return;
    }

    const post = await submit(draft.data.caption, file, requestId);

    if (!post) {
      // Caption and image are kept so the user can retry.
      return;
    }

    setCaption("");
    setFile(null);
    startNewDraft();
    onPublished(post);
  }

  function handleFileChange(selected: File | null) {
    setFile(selected);
    startNewDraft();
    reset();
  }

  const showProgress = busy || state.phase === "completed";
  const statusText = state.phase === "idle" ? "" : UPLOAD_LABELS[state.phase];

  return (
    <section className={styles.uploadCard} aria-label="Evidence submission">
      <header>
        <h2>Submit Community Evidence</h2>

        <p>
          {user
            ? `Posting as ${user.displayName ?? user.email ?? "Community Member"}`
            : "Sign in to submit community evidence."}
        </p>
      </header>

      <form onSubmit={handleSubmit} aria-busy={busy}>
        <fieldset className={styles.fieldset} disabled={!user || busy}>
          <div className={styles.field}>
            <label htmlFor={captionId}>Evidence caption</label>

            <textarea
              id={captionId}
              name="caption"
              value={caption}
              maxLength={2000}
              rows={4}
              required
              placeholder="Describe your evidence..."
              aria-invalid={captionError ? true : undefined}
              aria-describedby={captionError ? captionErrorId : undefined}
              onChange={(event) => {
                setCaption(event.target.value);
                setCaptionError("");
                startNewDraft();
                reset();
              }}
            />

            <span className={styles.counter}>{caption.length}/2000</span>

            <p id={captionErrorId} role="alert" className={uploadStyles.error}>
              {captionError}
            </p>
          </div>

          <ImageUpload file={file} disabled={!user || busy} onChange={handleFileChange} />
        </fieldset>

        {showProgress && (
          <div className={uploadStyles.progressPanel}>
            <div className={uploadStyles.progressHeader}>
              <span>{UPLOAD_LABELS[state.phase]}</span>
              <span>{state.progress}%</span>
            </div>

            <div
              className={uploadStyles.progressTrack}
              role="progressbar"
              aria-label="Image upload progress"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={state.progress}
              aria-valuetext={`${UPLOAD_LABELS[state.phase]} ${state.progress}%`}
            >
              <div
                className={uploadStyles.progressFill}
                data-completed={state.phase === "completed"}
                style={{ width: `${state.progress}%` }}
              />
            </div>
          </div>
        )}

        <p
          id={statusId}
          role="status"
          className={state.phase === "completed" ? uploadStyles.success : uploadStyles.status}
        >
          {statusText}
        </p>

        <p role="alert" className={uploadStyles.error}>
          {state.error}
        </p>

        {/* Outside the disabled fieldset so Cancel stays usable while busy. */}
        <div className={uploadStyles.actions}>
          {canCancel && (
            <button type="button" className={uploadStyles.cancelButton} onClick={cancel}>
              Cancel upload
            </button>
          )}

          <button
            type="submit"
            className={styles.primaryButton}
            disabled={!user || busy || !caption.trim()}
            aria-describedby={statusId}
          >
            {busy
              ? "Publishing..."
              : state.phase === "error" || state.phase === "cancelled"
                ? "Retry submission"
                : "Publish evidence"}
          </button>
        </div>
      </form>
    </section>
  );
}

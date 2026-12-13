import {
  useEffect,
  useId,
  useState,
} from "react";

import type { FormEvent } from "react";

import {
  createPostFormData,
} from "../../../exercises/exercise-0.2/utils/formData.utils";

import {
  postDraftSchema,
} from "../../../exercises/exercise-0.2/schemas/post.schema";

import {
  validateEvidenceImage,
} from "../utils/evidence.utils";

import styles from "../styles/SocialFeed.module.css";

interface EvidenceUploadFormProps {
  authenticated: boolean;
  authorName: string | null;
}

export default function EvidenceUploadForm({
  authenticated,
  authorName,
}: EvidenceUploadFormProps) {
  const captionId = useId();
  const imageId = useId();
  const errorId = useId();

  const [caption, setCaption] = useState("");

  const [selection, setSelection] = useState<{
    file: File;
    url: string;
  } | null>(null);
  const image = selection?.file ?? null;
  const previewUrl = selection?.url ?? null;
  const [error, setError] = useState("");
  const [errorField, setErrorField] = useState<"caption" | "image" | null>(null);
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (!previewUrl) return;
    return () => URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  function handleImageChange(
    file: File | undefined
  ) {
    setError("");
    setErrorField(null);
    setStatus("");

    if (!file) {
      setSelection(null);
      return;
    }

    const validationError =
      validateEvidenceImage(file);

    if (validationError) {
      setSelection(null);
      setErrorField("image");
      setError(validationError);
      return;
    }

    setSelection({ file, url: URL.createObjectURL(file) });
  }

  function handleSubmit(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    setError("");
    setErrorField(null);
    setStatus("");

    if (!authenticated) {
      setError("Please sign in first.");
      return;
    }

    const result = postDraftSchema.safeParse({
      caption,
    });

    if (!result.success) {
      setErrorField("caption");
      setError(
        result.error.issues[0]?.message ??
          "Invalid evidence caption."
      );

      return;
    }

    if (image) {
      const validationError =
        validateEvidenceImage(image);

      if (validationError) {
        setErrorField("image");
        setError(validationError);
        return;
      }
    }

    const formData = createPostFormData(
      result.data,
      image ?? undefined
    );

    if (!formData.has("caption")) {
      setError("Unable to prepare evidence.");
      return;
    }

    setStatus(
      "Evidence draft checked. Uploading and publishing are not available yet."
    );
  }

  return (
    <section
      className={styles.uploadCard}
      aria-label="Evidence submission"
    >
      <header>
        <h2>Submit Community Evidence</h2>

        <p>
          {authenticated
            ? `Posting as ${authorName ?? "Member"}`
            : "Sign in to submit community evidence."}
        </p>
      </header>

      <form onSubmit={handleSubmit}>
        <fieldset
          className={styles.fieldset}
          disabled={!authenticated}
        >
          <div className={styles.field}>
            <label htmlFor={captionId}>
              Evidence caption
            </label>

            <textarea
              id={captionId}
              name="caption"
              aria-invalid={errorField === "caption" || undefined}
              aria-describedby={errorField === "caption" ? errorId : undefined}
              value={caption}
              maxLength={2000}
              rows={4}
              required
              placeholder="Describe your evidence..."
              onChange={(event) => {
                setCaption(event.target.value);
                if (errorField === "caption") {
                  setError("");
                  setErrorField(null);
                }
                setStatus("");
              }}
            />

            <span className={styles.counter}>
              {caption.length}/2000
            </span>
          </div>

          <div className={styles.field}>
            <label htmlFor={imageId}>
              Evidence image
            </label>

            <input
              id={imageId}
              name="media"
              aria-invalid={errorField === "image" || undefined}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              aria-describedby={errorField === "image" ? errorId : undefined}
              onChange={(event) => {
                handleImageChange(
                  event.target.files?.[0]
                );

                event.target.value = "";
              }}
            />

            <small>
              JPEG, PNG, WebP — maximum 5 MB.
            </small>
          </div>

          {image && previewUrl && (
            <div className={styles.preview}>
              <img
                src={previewUrl}
                alt="Preview of selected evidence"
              />

              <p>{image.name}</p>

              <button
                type="button"
                className={styles.secondaryButton}
                onClick={() => {
                  setSelection(null);
                  setStatus("");
                }}
              >
                Remove image
              </button>
            </div>
          )}

          <div
            id={errorId}
            role="alert"
            className={styles.error}
          >
            {error}
          </div>

          <div className={styles.formActions}>
            <button
              type="submit"
              className={styles.primaryButton}
            >
              Prepare submission
            </button>
          </div>
        </fieldset>

        <p
          role="status"
          className={styles.status}
        >
          {status}
        </p>
      </form>
    </section>
  );
}

import { useEffect, useId, useState } from "react";

import { validateEvidenceImage } from "../../sprint-1/utils/evidence.utils";

import styles from "../styles/ImageUpload.module.css";

interface ImageUploadProps {
  file: File | null;
  disabled: boolean;
  onChange: (file: File | null) => void;
}

export default function ImageUpload({ file, disabled, onChange }: ImageUploadProps) {
  const inputId = useId();
  const hintId = useId();
  const errorId = useId();

  const [error, setError] = useState("");

  const [preview, setPreview] = useState<{ file: File; url: string } | null>(null);

  // The object URL is created when the file is chosen and revoked
  // when it is replaced or the component unmounts.
  useEffect(() => {
    if (!preview) {
      return;
    }

    return () => {
      URL.revokeObjectURL(preview.url);
    };
  }, [preview]);

  const previewUrl = preview?.file === file ? preview.url : null;

  function selectFile(selected: File | undefined) {
    setError("");

    if (!selected) {
      return;
    }

    const validationError = validateEvidenceImage(selected);

    if (validationError) {
      setError(validationError);
      onChange(null);
      return;
    }

    setPreview({ file: selected, url: URL.createObjectURL(selected) });
    onChange(selected);
  }

  return (
    <div className={styles.container}>
      <label htmlFor={inputId} className={styles.label}>
        Evidence image
      </label>

      <input
        id={inputId}
        className={styles.input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        disabled={disabled}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${hintId} ${errorId}` : hintId}
        onChange={(event) => {
          selectFile(event.target.files?.[0]);
          event.target.value = "";
        }}
      />

      <p id={hintId} className={styles.hint}>
        JPEG, PNG or WebP. Maximum 5 MB.
      </p>

      <p id={errorId} role="alert" className={styles.error}>
        {error}
      </p>

      {file && previewUrl && (
        <div className={styles.preview}>
          <img src={previewUrl} alt="Preview of selected evidence" />

          <div className={styles.fileDetails}>
            <div>
              <strong>{file.name}</strong>
              <p>
                {file.type.replace("image/", "").toUpperCase()} ·{" "}
                {(file.size / 1024 / 1024).toFixed(2)} MB
              </p>
            </div>

            <button
              type="button"
              disabled={disabled}
              className={styles.removeButton}
              onClick={() => {
                onChange(null);
                setError("");
              }}
            >
              Remove image
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

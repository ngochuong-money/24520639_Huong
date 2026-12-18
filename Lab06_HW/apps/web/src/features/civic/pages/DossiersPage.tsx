import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { createDossierSchema } from "@s3t/shared";

import { useAuth } from "../../auth/auth.context";
import { getDossiers, submitDossier } from "../civic.service";
import { useCivicResource } from "../useCivicResource";
import styles from "../Civic.module.css";

function DossiersWorkspace({
  authenticated,
}: {
  authenticated: boolean;
}) {
  const navigate = useNavigate();

  const [pending, setPending] = useState(false);
  const submission = useRef<AbortController | null>(null);
  useEffect(() => () => submission.current?.abort(), []);
  const [submitError, setSubmitError] = useState("");

  const load = useCallback(
    (signal: AbortSignal) =>
      getDossiers(authenticated, signal),
    [authenticated],
  );

  const { data, loading, error, retry } =
    useCivicResource(load);

  async function handleSubmit(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();
    if (submission.current) return;

    const formData = new FormData(event.currentTarget);
    const postId = String(formData.get("postId") ?? "").trim();

    const result = createDossierSchema.safeParse({
      title: formData.get("title"),
      summary: formData.get("summary"),
      category: formData.get("category"),
      ...(postId ? { postId } : {}),
    });

    if (!result.success) {
      setSubmitError(
        result.error.issues[0]?.message ?? "Invalid submission",
      );
      return;
    }

    const controller = new AbortController();
    submission.current = controller;
    setPending(true);
    setSubmitError("");

    try {
      const dossier = await submitDossier(result.data, controller.signal);
      if (controller.signal.aborted) return;
      navigate(`/dossier/${dossier.id}`);
    } catch (error) {
      if (controller.signal.aborted) return;
      setSubmitError(
        error instanceof Error
          ? error.message
          : "Submission failed",
      );
    } finally {
      submission.current = null;
      if (!controller.signal.aborted) setPending(false);
    }
  }

  return (
    <section className={styles.page}>
      <h1>Evidence Dossiers</h1>

      {authenticated ? (
        <form
          className={styles.card}
          onSubmit={handleSubmit}
        >
          <h2>Submit evidence</h2>

          <label>
            Title
            <input
              name="title"
              required
              minLength={5}
              maxLength={150}
            />
          </label>

          <label>
            Category
            <select name="category">
              <option value="COMMUNITY">Community</option>
              <option value="LEGAL">Legal</option>
            </select>
          </label>

          <label>
            Evidence summary
            <textarea
              name="summary"
              required
              minLength={20}
              maxLength={5000}
              rows={5}
            />
          </label>

          <label>
            Your evidence post ID (optional)
            <input name="postId" pattern="[a-f0-9]{24}" />
          </label>

          <p>
            Submissions remain private until reviewed.
          </p>

          {submitError && (
            <p role="alert">{submitError}</p>
          )}

          <button type="submit" disabled={pending}>
            {pending ? "Submitting..." : "Submit evidence"}
          </button>
        </form>
      ) : (
        <p>Sign in to submit an evidence dossier.</p>
      )}

      {loading && <p role="status">Loading dossiers...</p>}

      {error && (
        <div role="alert">
          <p>{error}</p>
          <button type="button" onClick={retry}>Retry</button>
        </div>
      )}

      {data?.length === 0 && <p>No dossiers available.</p>}

      <div className={styles.dossierGrid}>
        {data?.map((dossier) => (
          <article key={dossier.id} className={styles.card}>
            <span
              className={styles.badge}
              data-status={dossier.verificationStatus}
            >
              {dossier.verificationStatus}
            </span>

            <h2>{dossier.title}</h2>

            <p>{dossier.category}</p>

            <p>{dossier.summary.slice(0, 180)}</p>

            <Link to={`/dossier/${dossier.id}`}>
              View dossier
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}

export default function DossiersPage() {
  const auth = useAuth();

  return (
    <DossiersWorkspace
      key={
        auth.status === "authenticated"
          ? auth.user.id
          : auth.status
      }
      authenticated={auth.status === "authenticated"}
    />
  );
}

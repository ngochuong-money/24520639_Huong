import { postIdSchema } from '@s3t/shared';
import { useCallback } from "react";
import { Link, useParams } from "react-router-dom";

import { useAuth } from "../../auth/auth.context";
import { getDossier } from "../civic.service";
import { useCivicResource } from "../useCivicResource";
import styles from "../Civic.module.css";

const statusDescriptions = {
  SUBMITTED: "Submitted evidence awaiting review.",
  UNVERIFIED: "This information has not been verified.",
  VERIFIED: "This information has passed the verification process.",
  REJECTED: "This submission was not accepted.",
};

function DossierDetails({
  id,
  authenticated,
}: {
  id: string;
  authenticated: boolean;
}) {
  const load = useCallback(
    (signal: AbortSignal) =>
      getDossier(id, authenticated, signal),
    [id, authenticated],
  );

  const { data, loading, error, retry } =
    useCivicResource(load);

  if (loading) {
    return <p role="status">Loading dossier...</p>;
  }

  if (error || !data) {
    return (
      <section role="alert">
        <h1>Dossier unavailable</h1>
        <p>{error || "Dossier not found"}</p>
        <button type="button" onClick={retry}>Retry</button>
        <Link to="/justice/dossiers">Back to dossiers</Link>
      </section>
    );
  }

  return (
    <section className={styles.page}>
      <Link to="/justice/dossiers">Back to dossiers</Link>

      <article className={styles.card}>
        <span
          className={styles.badge}
          data-status={data.verificationStatus}
        >
          {data.verificationStatus}
        </span>

        <h1>{data.title}</h1>

        <p>{data.category}</p>

        <p>{statusDescriptions[data.verificationStatus]}</p>

        <time dateTime={data.createdAt}>
          {new Date(data.createdAt).toLocaleDateString()}
        </time>

        <p className={styles.summary}>{data.summary}</p>

        {data.postId && (
          <Link to={`/justice?post=${data.postId}#post-${data.postId}`}>
            View source evidence
          </Link>
        )}
      </article>
    </section>
  );
}

export default function DossierDetailPage() {
  const { id } = useParams();
  const auth = useAuth();

  if (!id || !postIdSchema.safeParse(id).success) {
    return <p role="alert">Dossier not found.</p>;
  }

  const viewer =
    auth.status === "authenticated"
      ? auth.user.id
      : auth.status;

  return (
    <DossierDetails
      key={`${id}:${viewer}`}
      id={id}
      authenticated={auth.status === "authenticated"}
    />
  );
}

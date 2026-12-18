import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Pusher from "pusher-js";

import {
  PETITION_CHANNEL,
  PETITION_EVENT,
  petitionEventSchema,
} from "@s3t/shared";

import { useAuth } from "../../auth/auth.context";

import {
  fetchPetition,
  submitPetition,
} from "../civic.service";

import styles from "../Civic.module.css";

function PetitionContent({
  authenticated,
}: {
  authenticated: boolean;
}) {
  const [count, setCount] = useState<number | null>(null);
  const [signed, setSigned] = useState<boolean | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const submission = useRef<AbortController | null>(null);
  useEffect(() => () => submission.current?.abort(), []);

  useEffect(() => {
    const lifetime = new AbortController();
    let controller: AbortController | undefined;

    function sync() {
      controller?.abort();

      const request = new AbortController();
      controller = request;

      void fetchPetition(authenticated, request.signal)
        .then((result) => {
          if (lifetime.signal.aborted || request.signal.aborted) return;

          setCount((current) =>
            Math.max(current ?? 0, result.count),
          );

          setSigned((current) =>
            Boolean(current || result.signed),
          );

          setError("");
        })
        .catch(() => {
          if (!lifetime.signal.aborted && !request.signal.aborted) {
            setError("Unable to synchronize petition.");
          }
        });
    }

    const key = import.meta.env.VITE_PUSHER_KEY;
    const cluster = import.meta.env.VITE_PUSHER_CLUSTER;

    const pusher =
      key && cluster
        ? new Pusher(key, { cluster })
        : null;

    const channel = pusher?.subscribe(PETITION_CHANNEL);

    function onUpdate(payload: unknown) {
      const result = petitionEventSchema.safeParse(payload);

      if (!result.success || lifetime.signal.aborted) return;

      setCount((current) =>
        Math.max(current ?? 0, result.data.count),
      );
    }

    channel?.bind(PETITION_EVENT, onUpdate);
    channel?.bind("pusher:subscription_succeeded", sync);
    pusher?.connection.bind("connected", sync);

    sync();

    // Recover from missed broadcasts without refetching the feed.
    const timer = window.setInterval(sync, 60_000);

    return () => {
      lifetime.abort();

      controller?.abort();
      window.clearInterval(timer);

      channel?.unbind(PETITION_EVENT, onUpdate);
      channel?.unbind("pusher:subscription_succeeded", sync);
      pusher?.connection.unbind("connected", sync);
      pusher?.unsubscribe(PETITION_CHANNEL);
      pusher?.disconnect();
    };
  }, [authenticated, attempt]);

  async function handleSign() {
    if (!authenticated || signed !== false || submission.current) return;

    const controller = new AbortController();
    submission.current = controller;
    setPending(true);
    setError("");

    try {
      const result = await submitPetition(controller.signal);
      if (controller.signal.aborted) return;

      setCount((current) =>
        Math.max(current ?? 0, result.count),
      );
      setSigned(result.signed);
    } catch {
      if (controller.signal.aborted) return;
      setError("Unable to sign the petition. Please retry.");
    } finally {
      submission.current = null;
      if (!controller.signal.aborted) setPending(false);
    }
  }

  return (
    <section
      className={styles.petitionCard}
      aria-labelledby="petition-title"
    >
      <h2 id="petition-title">Community Petition</h2>

      <p>
        Support responsible evidence review and community
        accountability.
      </p>

      <div aria-live="polite" aria-atomic="true">
        <strong className={styles.counter}>
          {count === null ? "—" : count.toLocaleString()}
        </strong>

        <p>Community supporters</p>
      </div>

      {authenticated ? (
        <button
          type="button"
          onClick={handleSign}
          disabled={pending || signed !== false}
        >
          {pending
            ? "Signing..."
            : signed
              ? "Petition signed"
              : "Sign petition"}
        </button>
      ) : (
        <p>Sign in to support the petition.</p>
      )}

      {error && (
        <div role="alert">
          <p>{error}</p>

          <button type="button" onClick={() => setAttempt((value) => value + 1)}>
            Synchronize again
          </button>
        </div>
      )}

      <Link to="/justice/dossiers">Explore evidence dossiers</Link>
    </section>
  );
}

export function PetitionCard() {
  const auth = useAuth();

  return (
    <PetitionContent
      key={
        auth.status === "authenticated"
          ? auth.user.id
          : auth.status
      }
      authenticated={auth.status === "authenticated"}
    />
  );
}

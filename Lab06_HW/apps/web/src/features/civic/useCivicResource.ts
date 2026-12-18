import { useEffect, useState } from "react";

export function useCivicResource<T>(
  load: (signal: AbortSignal) => Promise<T>,
) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{
    load: typeof load;
    attempt: number;
    data: T | null;
    error: string;
  } | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    void load(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setResult({ load, attempt, data, error: "" });
        }
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setResult({
            load,
            attempt,
            data: null,
            error: error instanceof Error ? error.message : "Unable to load content",
          });
        }
      });

    return () => controller.abort();
  }, [load, attempt]);

  const current = result?.load === load && result.attempt === attempt ? result : null;
  return {
    data: current?.data ?? null,
    loading: current === null,
    error: current?.error ?? "",
    retry: () => setAttempt((value) => value + 1),
  };
}

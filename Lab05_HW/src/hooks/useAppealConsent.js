import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

export default function useAppealConsent() {
  const [pending, setPending] =
    useState(null);

  const resolverRef = useRef(null);

  const finish = useCallback((approved) => {
    const current = resolverRef.current;

    if (!current) return;

    resolverRef.current = null;

    current.signal?.removeEventListener(
      'abort',
      current.abort
    );

    setPending(null);

    current.resolve(approved === true);
  }, []);

  const requestConsent = useCallback(
    (payload, { signal } = {}) => {
      if (
        resolverRef.current ||
        signal?.aborted
      ) {
        return Promise.resolve(false);
      }

      return new Promise((resolve) => {
        const abort = () => finish(false);

        resolverRef.current = {
          resolve,
          signal,
          abort,
        };

        signal?.addEventListener(
          'abort',
          abort,
          { once: true }
        );

        setPending(payload);
      });
    },
    [finish]
  );

  useEffect(() => {
    return () => {
      const current = resolverRef.current;

      if (!current) return;

      resolverRef.current = null;

      current.signal?.removeEventListener(
        'abort',
        current.abort
      );

      current.resolve(false);
    };
  }, []);

  return {
    pending,
    requestConsent,
    approve: () => finish(true),
    deny: () => finish(false),
  };
}

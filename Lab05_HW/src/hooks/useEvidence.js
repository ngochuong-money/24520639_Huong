import { useEffect, useState } from 'react';

import {
  useEvidenceDispatch,
} from '../context/useAppContext.js';

const API_URL =
  import.meta.env.VITE_API_URL ||
  'http://localhost:5000/api/v2';

export default function useEvidence() {
  const dispatch = useEvidenceDispatch();

  const [request, setRequest] = useState({
    attempt: 0,
    status: 'loading',
    error: '',
  });

  const { attempt } = request;

  useEffect(() => {
    const controller = new AbortController();

    async function loadEvidence() {
      try {
        const response = await fetch(
          `${API_URL}/reels`,
          { signal: controller.signal }
        );

        if (!response.ok) {
          throw new Error('Unable to load evidence');
        }

        const result = await response.json();

        if (!result.success || !Array.isArray(result.data)) {
          throw new Error('Invalid evidence response');
        }

        if (controller.signal.aborted) return;

        dispatch({
          type: 'SET_EVIDENCE',
          payload: result.data,
        });

        setRequest((previous) => ({
          ...previous,
          status: 'success',
          error: '',
        }));
      } catch (error) {
        if (controller.signal.aborted) return;

        setRequest((previous) => ({
          ...previous,
          status: 'error',
          error: error.message,
        }));
      }
    }

    loadEvidence();

    return () => controller.abort();
  }, [dispatch, attempt]);

  function retry() {
    setRequest((previous) => ({
      attempt: previous.attempt + 1,
      status: 'loading',
      error: '',
    }));
  }

  return {
    status: request.status,
    error: request.error,
    retry,
  };
}

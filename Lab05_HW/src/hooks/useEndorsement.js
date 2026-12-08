import {
  useRef,
  useState,
} from 'react';

import {
  useEvidenceDispatch,
} from '../context/useAppContext.js';

const API_URL =
  import.meta.env.VITE_API_URL ||
  'http://localhost:5000/api/v2';

let sessionPromise = null;

function ensureVoterSession() {
  if (!sessionPromise) {
    sessionPromise = fetch(
      `${API_URL}/voter/session`,
      {
        credentials: 'include',
      }
    )
      .then((response) => {
        if (!response.ok) {
          throw new Error(
            'Unable to initialize voter session'
          );
        }
      })
      .catch((error) => {
        sessionPromise = null;
        throw error;
      });
  }

  return sessionPromise;
}

export default function useEndorsement(reelId) {
  const dispatch = useEvidenceDispatch();
  const pendingRef = useRef(false);

  const [pending, setPending] = useState(false);
  const [endorsed, setEndorsed] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState(false);

  async function endorse() {
    if (pendingRef.current || endorsed) {
      return;
    }

    pendingRef.current = true;

    setPending(true);
    setMessage('');
    setError(false);

    try {
      await ensureVoterSession();

      const sendRequest = () =>
        fetch(
          `${API_URL}/reels/${reelId}/endorse`,
          {
            method: 'PATCH',
            credentials: 'include',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({}),
          }
        );

      let response = await sendRequest();

      if (response.status === 401) {
        sessionPromise = null;

        await ensureVoterSession();

        response = await sendRequest();
      }

      const result = await response.json();

      if (response.status === 409) {
        setEndorsed(true);

        setMessage(
          'You have already endorsed this reel.'
        );

        return;
      }

      if (!response.ok || !result.success) {
        throw new Error(
          result.error?.message ||
          'Unable to submit endorsement'
        );
      }

      dispatch({
        type: 'UPDATE_ENDORSEMENTS',
        payload: result.data,
      });

      setEndorsed(true);
      setMessage('Endorsement submitted successfully.');
    } catch (requestError) {
      setError(true);
      setMessage(requestError.message);
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  }

  return {
    pending,
    endorsed,
    message,
    error,
    endorse,
  };
}

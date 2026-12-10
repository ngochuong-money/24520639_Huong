import {
  useEffect,
  useState,
  useRef,
  useCallback,
} from 'react';

import { useChatState, useChatDispatch } from '../context/ChatContext.js';

const API_URL =
  import.meta.env.VITE_API_URL ||
  'http://localhost:5000/api/v2';

export default function useRoomMessages(
  roomId,
  user
) {
  const dispatch = useChatDispatch();
  const { messagesByRoom } = useChatState();
  const messages = messagesByRoom[roomId] || [];
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [historyError, setHistoryError] =
    useState('');

  const [sendError, setSendError] =
    useState('');

  const [revision, setRevision] = useState(0);

  const sendingRef = useRef(false);
  const sendControllerRef = useRef(null);

  useEffect(() => {
    return () => {
      sendControllerRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (!user) return;

    const controller = new AbortController();

    async function loadHistory() {
      try {
        const token = await user.getIdToken();

        if (controller.signal.aborted) return;

        const response = await fetch(
          `${API_URL}/rooms/${roomId}/messages?limit=50`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            signal: controller.signal,
          }
        );

        const result = await response.json();

        if (!response.ok || !result.success || !Array.isArray(result.data)) {
          throw new Error(
            result.error?.message ||
            'Unable to load messages'
          );
        }

        if (!controller.signal.aborted) {
          dispatch({ type: 'MERGE_MESSAGES', payload: { roomId, messages: result.data } });

          setHistoryError('');
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          setHistoryError(error.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    void loadHistory();

    return () => controller.abort();
  }, [roomId, user, revision, dispatch]);

  const retry = useCallback(() => {
    setLoading(true);
    setHistoryError('');
    setRevision((value) => value + 1);
  }, []);

  async function sendMessage(content) {
    const messageContent = content.trim();

    if (
      !user ||
      sendingRef.current ||
      !messageContent ||
      messageContent.length > 1000
    ) {
      return false;
    }

    sendingRef.current = true;
    setSending(true);
    setSendError('');

    const controller = new AbortController();

    sendControllerRef.current = controller;

    try {
      const token = await user.getIdToken();

      if (controller.signal.aborted) {
        return false;
      }

      const response = await fetch(
        `${API_URL}/rooms/${roomId}/messages`,
        {
          method: 'POST',

          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },

          body: JSON.stringify({
            messageContent,
          }),

          signal: controller.signal,
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(
          result.error?.message ||
          'Unable to send message'
        );
      }

      if (
        !controller.signal.aborted
      ) {
        dispatch({ type: 'MERGE_MESSAGES', payload: { roomId, messages: [result.data] } });

        return true;
      }

      return false;
    } catch (error) {
      if (
        !controller.signal.aborted
      ) {
        setSendError(error.message);
      }

      return false;
    } finally {
      sendingRef.current = false;

      if (
        !controller.signal.aborted
      ) {
        setSending(false);
      }
    }
  }

  return {
    messages,
    loading,
    sending,
    historyError,
    sendError,
    retry,
    sendMessage,
  };
}

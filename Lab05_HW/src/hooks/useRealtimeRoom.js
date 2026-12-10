import { useEffect } from 'react';

import {
  auth,
} from '../config/firebase.js';

import {
  getPusherClient,
} from '../config/pusher.js';

const API_URL =
  import.meta.env.VITE_API_URL ||
  'http://localhost:5000/api/v2';

export default function useRealtimeRoom(
  roomId,
  dispatch
) {
  useEffect(() => {
    if (!roomId) return;

    const user = auth.currentUser;

    if (!user) return;

    const lifecycle = new AbortController();
    let historyController = null;
    let reconciliationTimer = null;
    let pusher;

    const channelName =
      `private-room-${roomId}`;

    function setStatus(status) {
      if (lifecycle.signal.aborted) return;

      dispatch({
        type: 'SET_CONNECTION_STATE',
        payload: {
          roomId,
          status,
        },
      });
    }

    function mergeMessages(messages) {
      if (lifecycle.signal.aborted) return;

      dispatch({
        type: 'MERGE_MESSAGES',
        payload: {
          roomId,
          messages,
        },
      });
    }

    async function reconcileHistory() {
      historyController?.abort();

      const controller =
        new AbortController();

      historyController = controller;

      try {
        const token =
          await user.getIdToken();

        if (
          lifecycle.signal.aborted ||
          controller.signal.aborted
        ) {
          return;
        }

        const response = await fetch(
          `${API_URL}/rooms/${roomId}/messages?limit=100`,
          {
            headers: {
              Authorization:
                `Bearer ${token}`,
            },

            signal: controller.signal,
          }
        );

        const result =
          await response.json();

        if (
          !response.ok ||
          !result.success
        ) {
          throw new Error(
            'Unable to reconcile messages'
          );
        }

        if (
          !lifecycle.signal.aborted &&
          !controller.signal.aborted
        ) {
          mergeMessages(result.data);
        }
      } catch (error) {
        if (
          !lifecycle.signal.aborted &&
          !controller.signal.aborted
        ) {
          console.warn(
            'Chat history reconciliation failed:',
            error.message
          );
        }
      }
    }

    function handleMessage(message) {
      if (
        !lifecycle.signal.aborted &&
        message?.roomId === roomId
      ) {
        mergeMessages([message]);
      }
    }

    function handleSubscribed() {
      setStatus('connected');

      void reconcileHistory();

      clearInterval(reconciliationTimer);

      reconciliationTimer = setInterval(
        () => {
          void reconcileHistory();
        },
        30000
      );
    }

    function handleSubscriptionError() {
      setStatus('error');
    }

    function handleConnectionChange({
      current,
    }) {
      switch (current) {
        case 'connected':
          setStatus('connecting');
          break;

        case 'connecting':
          setStatus('connecting');
          break;

        case 'unavailable':
          setStatus('reconnecting');
          break;

        case 'disconnected':
          setStatus('disconnected');
          break;

        case 'failed':
          setStatus('error');
          break;

        default:
          setStatus('connecting');
      }
    }

    setStatus('connecting');

    try {
      pusher = getPusherClient();
    } catch {
      setStatus('error');
      return;
    }

    const channel =
      pusher.subscribe(channelName);

    channel.bind(
      'new-message',
      handleMessage
    );

    channel.bind(
      'pusher:subscription_succeeded',
      handleSubscribed
    );

    channel.bind(
      'pusher:subscription_error',
      handleSubscriptionError
    );

    pusher.connection.bind(
      'state_change',
      handleConnectionChange
    );

    if (channel.subscribed) {
      handleSubscribed();
    }

    return () => {
      lifecycle.abort();

      historyController?.abort();

      clearInterval(reconciliationTimer);

      channel.unbind(
        'new-message',
        handleMessage
      );

      channel.unbind(
        'pusher:subscription_succeeded',
        handleSubscribed
      );

      channel.unbind(
        'pusher:subscription_error',
        handleSubscriptionError
      );

      pusher.connection.unbind(
        'state_change',
        handleConnectionChange
      );

      pusher.unsubscribe(channelName);
    };
  }, [roomId, dispatch]);
}

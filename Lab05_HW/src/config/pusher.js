import Pusher from 'pusher-js';

import {
  auth,
} from './firebase.js';

const API_URL =
  import.meta.env.VITE_API_URL ||
  'http://localhost:5000/api/v2';

let client = null;
let clientController = null;

export function getPusherClient() {
  if (client) {
    return client;
  }

  const key =
    import.meta.env.VITE_PUSHER_KEY;

  const cluster =
    import.meta.env.VITE_PUSHER_CLUSTER;

  if (!key || !cluster) {
    throw new Error(
      'Pusher configuration is missing'
    );
  }

  clientController = new AbortController();
  const signal = clientController.signal;
  client = new Pusher(key, {
    cluster,
    forceTLS: true,

    enabledTransports: ['ws', 'wss'],

    channelAuthorization: {
      customHandler: async (
        params,
        callback
      ) => {
        try {
          const user = auth.currentUser;

          if (!user) {
            throw new Error(
              'Authentication required'
            );
          }

          const token =
            await user.getIdToken();
          signal.throwIfAborted();

          const response = await fetch(
            `${API_URL}/pusher/auth`,
            {
              method: 'POST',
              signal,

              headers: {
                Authorization:
                  `Bearer ${token}`,

                'Content-Type':
                  'application/json',
              },

              body: JSON.stringify({
                socket_id:
                  params.socketId,

                channel_name:
                  params.channelName,
              }),
            }
          );

          if (!response.ok) {
            throw new Error(
              'Channel authorization failed'
            );
          }

          const result =
            await response.json();

          callback(null, result);
        } catch (error) {
          callback(error, null);
        }
      },
    },
  });

  return client;
}

export function disconnectPusher() {
  if (!client) return;

  clientController?.abort();
  clientController = null;
  client.disconnect();
  client = null;
}

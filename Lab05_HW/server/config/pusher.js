import Pusher from 'pusher';

let client = null;

export function getPusher() {
  if (client) {
    return client;
  }

  const {
    PUSHER_APP_ID,
    PUSHER_KEY,
    PUSHER_SECRET,
    PUSHER_CLUSTER,
  } = process.env;

  if (
    !PUSHER_APP_ID ||
    !PUSHER_KEY ||
    !PUSHER_SECRET ||
    !PUSHER_CLUSTER
  ) {
    throw new Error(
      'Pusher configuration is missing'
    );
  }

  client = new Pusher({
    appId: PUSHER_APP_ID,
    key: PUSHER_KEY,
    secret: PUSHER_SECRET,
    cluster: PUSHER_CLUSTER,
    useTLS: true,
  });

  return client;
}

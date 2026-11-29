import Pusher from 'pusher'

export function createPusher() {
  const appId = process.env.PUSHER_APP_ID
  const key = process.env.PUSHER_KEY
  const secret = process.env.PUSHER_SECRET
  const cluster = process.env.PUSHER_CLUSTER

  if (!appId || !key || !secret || !cluster) {
    throw new Error('Pusher server configuration is missing.')
  }

  return new Pusher({
    appId,
    key,
    secret,
    cluster,
    useTLS: true,
    timeout: 10000,
  })
}

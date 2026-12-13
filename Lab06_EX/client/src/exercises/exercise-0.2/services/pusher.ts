import Pusher from "pusher-js";

import { z } from "zod";

export const FEED_CHANNEL =
  "lab6-evidence-feed";

export const POST_CREATED_EVENT =
  "post-created";

const pusherConfigSchema = z.object({
  key: z.string().min(1),
  cluster: z.string().min(1),
});

const configResult = pusherConfigSchema.safeParse({
  key: import.meta.env.VITE_PUSHER_KEY,
  cluster: import.meta.env.VITE_PUSHER_CLUSTER,
});

export const pusherConfigured = configResult.success;

export function createPusherClient(): Pusher | null {
  if (!configResult.success) return null;
  const config = configResult.data;

  return new Pusher(config.key, {
    cluster: config.cluster,
    forceTLS: true,
  });
}

import Pusher from "pusher";
import { z } from "zod";

const pusherEnvSchema = z.object({
  PUSHER_APP_ID: z.string().min(1),
  PUSHER_KEY: z.string().min(1),
  PUSHER_SECRET: z.string().min(1),
  PUSHER_CLUSTER: z.string().min(1),
});

let pusher: Pusher | undefined;

export function getPusherServer() {
  if (pusher) {
    return pusher;
  }

  const config = pusherEnvSchema.parse(
    process.env
  );

  pusher = new Pusher({
    appId: config.PUSHER_APP_ID,
    key: config.PUSHER_KEY,
    secret: config.PUSHER_SECRET,
    cluster: config.PUSHER_CLUSTER,
    useTLS: true,
  });

  return pusher;
}

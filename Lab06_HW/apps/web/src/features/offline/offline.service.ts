import {
  postMutationSchema,
  type ViewerReaction,
  publicPostSchema,
  publicStorySchema,
} from "@s3t/shared";

import {
  getCurrentFirebaseUser,
} from "../auth/auth.service";

import {
  getMutations,
  saveMutation,
  removeMutation,
} from "./offline.db";

import type {
  QueueItem,
} from "./offline.types";

import type { z } from "zod";

export type SyncResult =
  | {
      kind: "POST_CREATE" | "POST_LIKE";
      post: z.infer<typeof publicPostSchema>;
      viewer: ViewerReaction;
    }
  | {
      kind: "STORY_CREATE";
      story: z.infer<typeof publicStorySchema>;
    };

import { signImage, uploadToMediaStorage, completeImage } from '../media/media.service';

async function prepareAttachments(item: QueueItem, signal: AbortSignal, isCurrentOwner: () => boolean): Promise<QueueItem> {
  if (item.kind === 'POST_LIKE') return item;
  let current = item;
  for (const attachment of item.attachments ?? []) {
    if (signal.aborted || !isCurrentOwner()) throw new DOMException('Session changed', 'AbortError');
    const signed = await signImage(attachment.file, signal);
    await uploadToMediaStorage(signed, attachment.file, signal, () => undefined);
    if (signal.aborted || !isCurrentOwner()) throw new DOMException('Session changed', 'AbortError');
    const result = await completeImage(signed.ticket, signal);
    const attachments = current.attachments?.filter(entry => entry.id !== attachment.id) ?? [];
    current = current.kind === 'POST_CREATE'
      ? { ...current, attachments, payload: { ...current.payload, mediaIds: current.payload.mediaIds.map(id => id === attachment.id ? result.asset.id : id) } }
      : { ...current, attachments, payload: { ...current.payload, mediaId: result.asset.id } };
    await saveMutation(current);
  }
  return current;
}

class SyncError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

const BASE =
  import.meta.env.VITE_API_BASE_URL ||
  "/api/v2";

async function sendMutation(
  item: QueueItem,
  signal: AbortSignal,
  isCurrentOwner: () => boolean,
): Promise<SyncResult> {
  const user = getCurrentFirebaseUser();

  if (!user) {
    throw new SyncError(
      401,
      "Authentication required",
    );
  }

  const token = await user.getIdToken();
  if (signal.aborted || !isCurrentOwner()) throw new DOMException('Session changed', 'AbortError');

  const path =
    item.kind === "POST_CREATE"
      ? "/posts"
      : item.kind === "STORY_CREATE"
        ? "/stories"
        : `/posts/${item.postId}/like`;

  const response = await fetch(
    `${BASE}${path}`,
    {
      method:
        item.kind === "POST_LIKE"
          ? "PUT"
          : "POST",

      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },

      body: JSON.stringify(item.payload),

      signal,
    },
  );

  if (!response.ok) {
    throw new SyncError(
      response.status,
      `Synchronization failed (${response.status})`,
    );
  }

  const data: unknown = await response.json();

  if (item.kind === "STORY_CREATE") {
    return {
      kind: item.kind,
      story: publicStorySchema.parse(data),
    };
  }

  return { kind: item.kind, ...postMutationSchema.parse(data) };
}

interface SyncOptions {
  ownerId: string;

  signal: AbortSignal;

  isCurrentOwner: () => boolean;

  onChange: () => Promise<void>;

  onSuccess: (
    result: SyncResult,
    requestId: string,
  ) => void;
}

const running = new Set<string>();

async function processQueue(
  options: SyncOptions,
) {
  if (running.has(options.ownerId)) return;

  if (!navigator.onLine) return;

  running.add(options.ownerId);

  try {
    const items = await getMutations(
      options.ownerId,
    );

    for (const item of items) {
      if (
        options.signal.aborted ||
        !options.isCurrentOwner() ||
        !navigator.onLine
      ) {
        break;
      }

      if (item.status === "FAILED") {
        continue;
      }

      let current: QueueItem = {
        ...item,
        status: "SYNCING",
        attempts: item.attempts + 1,
      };

      await saveMutation(current);
      await options.onChange();

      try {
        if (
          options.signal.aborted ||
          !options.isCurrentOwner()
        ) {
          await saveMutation({
            ...current,
            status: "PENDING",
          });

          break;
        }

        current = await prepareAttachments(current, options.signal, options.isCurrentOwner);
        const result = await sendMutation(
          current,
          options.signal,
          options.isCurrentOwner,
        );

        await removeMutation(
          current.ownerId,
          current.clientRequestId,
        );

        if (
          !options.signal.aborted &&
          options.isCurrentOwner()
        ) {
          options.onSuccess(
            result,
            current.clientRequestId,
          );
        }
      } catch (error) {
        const status =
          error instanceof SyncError
            ? error.status
            : 0;

        const retryable =
          status === 0 ||
          status === 401 ||
          status === 408 ||
          status === 429 ||
          status >= 500;

        const latest = (await getMutations(current.ownerId)).find(entry => entry.clientRequestId === current.clientRequestId) ?? current;
        await saveMutation({
          ...latest,
          status: retryable
            ? "PENDING"
            : "FAILED",

          error:
            error instanceof Error
              ? error.message
              : "Synchronization failed",
        });

        await options.onChange();

        // Preserve request order on temporary failure.
        if (retryable) break;
      }

      await options.onChange();
    }
  } finally {
    running.delete(options.ownerId);
  }
}

export async function synchronizeQueue(options: SyncOptions) {
  if (navigator.locks) {
    await navigator.locks.request(
      's3t-offline-' + options.ownerId,
      { ifAvailable: true },
      async lock => {
        if (lock && !options.signal.aborted) await processQueue(options);
      },
    );
  } else {
    await processQueue(options);
  }
}

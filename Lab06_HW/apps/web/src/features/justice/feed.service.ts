import {
  feedSnapshotSchema,
  viewerReactionSchema,
  postMutationSchema,
  publicStorySchema,
  mediaResultSchema,
  channelAuthResponseSchema,
} from '@s3t/shared';

import type {
  CreatePostInput,
  CreateStoryInput,
  ReactionInput,
  Storyline,
} from '@s3t/shared';

import type { z } from 'zod';

import {
  authenticatedRequest,
  getCurrentFirebaseUser,
} from '../auth/auth.service';

const BASE =
  import.meta.env.VITE_API_BASE_URL || '/api/v2';

async function publicRequest<T>(
  path: string,
  schema: z.ZodType<T>,
  signal: AbortSignal,
): Promise<T> {
  const response = await fetch(
    `${BASE}${path}`,
    { signal },
  );

  if (!response.ok) {
    throw new Error(
      `Request failed: ${response.status}`,
    );
  }

  const data: unknown = await response.json();

  return schema.parse(data);
}

function mutation<T>(
  path: string,
  input: unknown,
  schema: z.ZodType<T>,
  signal?: AbortSignal,
) {
  return authenticatedRequest(
    getCurrentFirebaseUser(),
    path,
    schema,
    {
      method: 'POST',

      headers: {
        'Content-Type': 'application/json',
      },

      body: JSON.stringify(input),

      ...(signal ? { signal } : {}),
    },
  );
}

export function getFeed(
  authenticated: boolean,
  signal: AbortSignal,
  focusId?: string,
  storyline: Storyline = 'JUSTICE',
) {
  const params = new URLSearchParams({ storyline });

  if (focusId) {
    params.set('post', focusId);
  }

  const path = `/posts?${params.toString()}`;

  return authenticated
    ? authenticatedRequest(
        getCurrentFirebaseUser(),
        path,
        feedSnapshotSchema,
        { signal },
      )
    : publicRequest(
        path,
        feedSnapshotSchema,
        signal,
      );
}

export function publishPost(
  input: CreatePostInput,
  signal: AbortSignal,
) {
  return mutation(
    '/posts',
    input,
    postMutationSchema,
    signal,
  );
}

export function publishStory(
  input: CreateStoryInput,
  signal: AbortSignal,
) {
  return mutation(
    '/stories',
    input,
    publicStorySchema,
    signal,
  );
}

export function reactToPost(
  id: string,
  input: ReactionInput,
  signal: AbortSignal,
) {
  return mutation(
    `/posts/${id}/reactions`,
    input,
    postMutationSchema,
    signal,
  );
}

export function getPublishedMedia(
  id: string,
  signal: AbortSignal,
) {
  return publicRequest(
    `/posts/media/${id}`,
    mediaResultSchema,
    signal,
  );
}

export function authorizeChannel(
  socketId: string,
  channelName: string,
  signal: AbortSignal,
) {
  return mutation(
    '/realtime/auth',

    {
      socket_id: socketId,
      channel_name: channelName,
    },

    channelAuthResponseSchema,

    signal,
  );
}

export function getViewerReaction(
  id: string,
  signal: AbortSignal,
) {
  return authenticatedRequest(
    getCurrentFirebaseUser(),

    `/posts/${id}/reactions`,

    viewerReactionSchema,

    { signal },
  );
}

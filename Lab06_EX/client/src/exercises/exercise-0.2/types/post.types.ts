import type { z } from "zod";

import type {
  postSchema,
  postDraftSchema,
} from "../schemas/post.schema";

export type Post = z.infer<typeof postSchema>;

export type PostDraft = z.infer<typeof postDraftSchema>;

export interface PostProps {
  post: Post;
  authenticated: boolean;
  canVerify: boolean;
}

export interface FeedState {
  posts: Post[];
  loading: boolean;
  error: string | null;
}

export type ConnectionStatus =
  | "connecting"
  | "connected"
  | "disconnected"
  | "unavailable";

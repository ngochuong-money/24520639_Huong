import type { Post } from "../types/post.types";

function newestFirst(first: Post, second: Post): number {
  return (
    Date.parse(second.createdAt) - Date.parse(first.createdAt) ||
    second._id.localeCompare(first._id)
  );
}

export function mergePosts(
  currentPosts: Post[],
  incomingPosts: Post[]
): Post[] {
  const postsById = new Map<string, Post>();

  for (const post of currentPosts) {
    postsById.set(post._id, post);
  }

  for (const post of incomingPosts) {
    if (!postsById.has(post._id)) {
      postsById.set(post._id, post);
    }
  }

  return Array.from(postsById.values()).sort(newestFirst);
}

/**
 * Inserts a post confirmed by the API (HTTP 201) or Pusher.
 * The same post may arrive from both sources; `_id` keeps it unique.
 */
export function mergePublishedPost(
  posts: Post[],
  incoming: Post
): Post[] {
  const postsById = new Map(posts.map((post) => [post._id, post]));

  postsById.set(incoming._id, incoming);

  return Array.from(postsById.values()).sort(newestFirst);
}

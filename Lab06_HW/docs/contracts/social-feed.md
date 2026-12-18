# Social Evidence Feed Contract

- Public feed history and active Stories.
- Firebase Bearer authentication for all mutations.
- Media references must belong to the authenticated user
  and exist in media_assets as verified images.
- Posts sorted by createdAt descending.
- Stories visible for 24 hours.
- Like and Verify accept explicit desired states.
- Share generates a valid post link.
- Public Pusher events contain no private user information
  or storage credentials.
- Private viewer reaction events require channel authorization.
- Each updated post has a monotonic revision.
- Apply immutable deltas using stable IDs.
- Subscribe before fetching history and replay concurrent deltas.
- Reconcile history only on initial load, reconnect or recovery.
- No full-feed refetch after ordinary mutations or live events.

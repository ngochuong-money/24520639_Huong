# Real-Time Event Contract

## Rooms

- community-appeal-hub: Community Appeal Hub
- hen-ho-nhung-khong-yeu: Hen Ho Nhung Khong Yeu

## Pipeline

MongoDB Change Streams -> Pusher -> React Hook -> Reducer

## Channels

- private-room-{roomId}

## Events

- new-message: Message document.
- evidence-updated: operationType and document.

## Lifecycle

- Scope subscriptions to the active room.
- Authenticate private channel subscriptions.
- useRealtimeRoom dependencies: roomId and dispatch.
- Never include messages in connection dependencies.
- Unbind listeners, unsubscribe and disconnect on cleanup.
- Close Change Streams during shutdown.
- Recover from stream errors.
- Cancel obsolete requests using AbortController.

## Acceptance Criteria

- Exactly one active WebSocket across 20+ messages.
- Live updates without refreshing.
- No duplicate messages or listeners.
- No stale data during rapid room switching.
- Safe merging of message history and live events.

## Multi-Room Realtime Messaging

### Event Pipeline

MongoDB Change Streams → Pusher → useRealtimeRoom → Chat Reducer

### Private Channels

- private-room-community-appeal-hub
- private-room-hen-ho-nhung-khong-yeu

### Event Name

new-message

### Event Payload

{
  "_id": "MongoDB ObjectId",
  "roomId": "community-appeal-hub",
  "authorId": "verified Firebase UID",
  "authorName": "Community member",
  "messageContent": "Hello",
  "createdAt": "ISO timestamp",
  "updatedAt": "ISO timestamp"
}

### Lifecycle Requirements

- One shared Pusher client per active chat workspace.
- Subscribe only to the active room.
- Authenticate private channels using Firebase ID tokens.
- Effect dependencies must be [roomId, dispatch].
- Never depend on messages or message count.
- Unbind listeners and unsubscribe on room changes.
- Disconnect when the chat workspace unmounts.
- Abort obsolete history requests.
- Merge history and live events by stable _id.
- Recover interrupted change streams.
- Reload history after reconnecting.
- Prevent cross-room message contamination.

### Connection States

- connecting
- connected
- reconnecting
- disconnected
- error

### Adaptive Layout

- Use CSS container queries.
- At container widths of 600px or less, display the room selector as an adaptive drawer.
- Maintain accessible keyboard navigation and focus management.

### Verification

- Two authenticated browser sessions receive live messages.
- Exactly one active WebSocket across 20+ messages per session.
- No duplicate messages.
- No obsolete subscriptions after switching rooms.
- Complete cleanup on workspace unmount.

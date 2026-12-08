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

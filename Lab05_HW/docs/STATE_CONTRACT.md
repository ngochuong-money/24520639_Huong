# State Contract

## Architecture

- React 19 with pure useReducer.
- AppStateContext and AppDispatchContext.
- Isolate unrelated state domains where necessary.

## Shared State

- theme
- activeRoom
- evidenceList
- filterTag
- filterStage
- currentPage
- pageSize
- messagesByRoom

## Actions

- SET_THEME
- SET_ACTIVE_ROOM
- SET_EVIDENCE
- SET_FILTER_TAG
- SET_FILTER_STAGE
- SET_PAGE
- SET_PAGE_SIZE
- SET_MESSAGES
- APPEND_MESSAGE
- UPDATE_REEL

## Invariants

- Pure, immutable and deterministic reducer transitions.
- No side effects inside reducers.
- Zero-effect derived filtering and pagination.
- Stable _id keys.
- Reset pagination when filters change.
- Deduplicate messages by _id.
- Keep unrelated form state isolated.
- Clean up all external effects.

## Shared Architecture Implementation

- Theme, evidence and chat use independent reducer domains.
- Each domain separates state and dispatch contexts.
- ThemeToggle subscribes only to theme state.
- Evidence updates must not trigger chat or theme consumers.
- Chat updates must not trigger evidence or theme consumers.
- Reducers return the existing state for unknown actions.
- All state transitions are immutable and deterministic.
- Theme synchronization is owned by AppProvider.
- Route-level components are lazy-loaded.

## Routes

- /: Redirect to /reels.
- /reels: Evidence Reels workspace.
- /copilot: Agentic WebMCP workspace.
- /chat: Community Chat workspace.
- *: Accessible Not Found page.

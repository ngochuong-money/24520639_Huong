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

import {
  mergeMatch,
  type FootballDashboard,
  type FootballDelta,
} from "@s3t/shared";

export interface FootballState
  extends FootballDashboard {
  loading: boolean;
  ready: boolean;
  error: string | null;
  buffer: FootballDelta[];
}

type Action =
  | { type: "SYNC_START" }
  | {
      type: "SYNC_SUCCESS";
      snapshot: FootballDashboard;
    }
  | {
      type: "SYNC_ERROR";
      message: string;
    }
  | {
      type: "DELTA";
      delta: FootballDelta;
    };

export const initialFootballState: FootballState = {
  matches: [],
  standings: null,
  loading: false,
  ready: false,
  error: null,
  buffer: [],
};

function applyDelta(
  state: FootballState,
  delta: FootballDelta,
): FootballState {
  if (delta.type === "match.upsert") {
    return {
      ...state,

      matches: mergeMatch(
        state.matches,
        delta.match,
      ),
    };
  }

  if (
    state.standings &&
    state.standings.current.revision >=
      delta.standings.current.revision
  ) {
    return state;
  }

  return {
    ...state,
    standings: delta.standings,
  };
}

export function footballReducer(
  state: FootballState,
  action: Action,
): FootballState {
  switch (action.type) {
    case "SYNC_START":
      return {
        ...state,
        loading: true,
        error: null,
        buffer: [],
      };

    case "SYNC_SUCCESS":
      return state.buffer.reduce(
        applyDelta,
        {
          ...initialFootballState,
          ...action.snapshot,
          ready: true,
        },
      );

    case "SYNC_ERROR":
      return {
        ...state,
        loading: false,
        error: action.message,
        buffer: [],
      };

    case "DELTA": {
      const updated = applyDelta(
        state,
        action.delta,
      );

      return state.loading
        ? {
            ...updated,
            buffer: [
              ...state.buffer,
              action.delta,
            ],
          }
        : updated;
    }
  }
}

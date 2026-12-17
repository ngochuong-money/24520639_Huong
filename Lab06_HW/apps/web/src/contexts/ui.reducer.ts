import type {
  UIAction,
  UIState,
} from './ui.types.js';

export const initialUIState: UIState = {
  theme: 'dark',
};

export function uiReducer(
  state: UIState,
  action: UIAction,
): UIState {
  switch (action.type) {
    case 'SET_THEME':
      if (state.theme === action.payload) {
        return state;
      }

      return {
        ...state,
        theme: action.payload,
      };

    case 'TOGGLE_THEME':
      return {
        ...state,
        theme:
          state.theme === 'dark'
            ? 'light'
            : 'dark',
      };

    default: {
      const exhaustiveCheck: never = action;

      return exhaustiveCheck;
    }
  }
}

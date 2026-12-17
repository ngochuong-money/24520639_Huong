import {
  useEffect,
  useReducer,
} from 'react';

import type { ReactNode } from 'react';

import {
  UIStateContext,
  UIDispatchContext,
} from './ui.context';

import {
  initialUIState,
  uiReducer,
} from './ui.reducer';

import type { UIState } from './ui.types';

const STORAGE_KEY = 's3t-pulse-theme';

function initializeState(
  defaultState: UIState,
): UIState {
  try {
    const storedTheme =
      localStorage.getItem(STORAGE_KEY);

    if (
      storedTheme === 'dark' ||
      storedTheme === 'light'
    ) {
      return {
        ...defaultState,
        theme: storedTheme,
      };
    }
  } catch {
    return defaultState;
  }

  return defaultState;
}

interface UIProviderProps {
  children: ReactNode;
}

export default function UIProvider({
  children,
}: UIProviderProps) {
  const [state, dispatch] = useReducer(
    uiReducer,
    initialUIState,
    initializeState,
  );

  useEffect(() => {
    document.documentElement.dataset.theme =
      state.theme;

    try {
      localStorage.setItem(
        STORAGE_KEY,
        state.theme,
      );
    } catch {
      // The theme remains available in memory.
    }
  }, [state.theme]);

  return (
    <UIDispatchContext.Provider value={dispatch}>
      <UIStateContext.Provider value={state}>
        {children}
      </UIStateContext.Provider>
    </UIDispatchContext.Provider>
  );
}

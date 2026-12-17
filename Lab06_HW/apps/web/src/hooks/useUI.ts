import { useContext } from 'react';

import {
  UIStateContext,
  UIDispatchContext,
} from '../contexts/ui.context';

export function useUIState() {
  const context = useContext(UIStateContext);

  if (!context) {
    throw new Error(
      'useUIState must be used within UIProvider',
    );
  }

  return context;
}

export function useUIDispatch() {
  const context = useContext(UIDispatchContext);

  if (!context) {
    throw new Error(
      'useUIDispatch must be used within UIProvider',
    );
  }

  return context;
}

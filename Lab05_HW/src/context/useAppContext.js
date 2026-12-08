import { useContext } from 'react';

import {
  ThemeStateContext,
  ThemeDispatchContext,
  EvidenceStateContext,
  EvidenceDispatchContext,
  ChatStateContext,
  ChatDispatchContext,
} from './AppContext.js';

function useRequiredContext(context) {
  const value = useContext(context);

  if (value === null) {
    throw new Error(
      'Context must be used inside AppProvider'
    );
  }

  return value;
}

export function useThemeState() {
  return useRequiredContext(ThemeStateContext);
}

export function useThemeDispatch() {
  return useRequiredContext(ThemeDispatchContext);
}

export function useEvidenceState() {
  return useRequiredContext(EvidenceStateContext);
}

export function useEvidenceDispatch() {
  return useRequiredContext(EvidenceDispatchContext);
}

export function useChatState() {
  return useRequiredContext(ChatStateContext);
}

export function useChatDispatch() {
  return useRequiredContext(ChatDispatchContext);
}

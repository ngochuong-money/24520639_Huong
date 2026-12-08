import { useEffect, useReducer } from 'react';

import {
  ThemeStateContext,
  ThemeDispatchContext,
  EvidenceStateContext,
  EvidenceDispatchContext,
  ChatStateContext,
  ChatDispatchContext,
} from './AppContext.js';

import {
  themeReducer,
  evidenceReducer,
  chatReducer,
  initialEvidenceState,
  initialChatState,
} from './appReducer.js';

function getInitialTheme() {
  try {
    const saved = localStorage.getItem('app-theme');

    if (saved === 'light' || saved === 'dark') {
      return saved;
    }
  } catch {
    return 'dark';
  }

  return 'dark';
}

function ThemeProvider({ children }) {
  const [theme, dispatch] = useReducer(
    themeReducer,
    'dark',
    getInitialTheme
  );

  useEffect(() => {
    document.documentElement.dataset.theme = theme;

    try {
      localStorage.setItem('app-theme', theme);
    } catch {
      // Theme remains usable when storage is unavailable.
    }
  }, [theme]);

  return (
    <ThemeStateContext.Provider value={theme}>
      <ThemeDispatchContext.Provider value={dispatch}>
        {children}
      </ThemeDispatchContext.Provider>
    </ThemeStateContext.Provider>
  );
}

function EvidenceProvider({ children }) {
  const [state, dispatch] = useReducer(
    evidenceReducer,
    initialEvidenceState
  );

  return (
    <EvidenceStateContext.Provider value={state}>
      <EvidenceDispatchContext.Provider value={dispatch}>
        {children}
      </EvidenceDispatchContext.Provider>
    </EvidenceStateContext.Provider>
  );
}

function ChatProvider({ children }) {
  const [state, dispatch] = useReducer(
    chatReducer,
    initialChatState
  );

  return (
    <ChatStateContext.Provider value={state}>
      <ChatDispatchContext.Provider value={dispatch}>
        {children}
      </ChatDispatchContext.Provider>
    </ChatStateContext.Provider>
  );
}

export default function AppProvider({ children }) {
  return (
    <ThemeProvider>
      <EvidenceProvider>
        <ChatProvider>
          {children}
        </ChatProvider>
      </EvidenceProvider>
    </ThemeProvider>
  );
}

import { useReducer } from 'react';

import {
  ChatStateContext,
  ChatDispatchContext,
} from './ChatContext.js';

import {
  chatReducer,
  initialChatState,
} from './chatReducer.js';

export default function ChatProvider({
  children,
}) {
  const [state, dispatch] = useReducer(
    chatReducer,
    initialChatState
  );

  return (
    <ChatDispatchContext.Provider
      value={dispatch}
    >
      <ChatStateContext.Provider
        value={state}
      >
        {children}
      </ChatStateContext.Provider>
    </ChatDispatchContext.Provider>
  );
}

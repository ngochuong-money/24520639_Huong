import {
  createContext,
  useContext,
} from 'react';

export const ChatStateContext =
  createContext(null);

export const ChatDispatchContext =
  createContext(null);

export function useChatState() {
  const context = useContext(
    ChatStateContext
  );

  if (!context) {
    throw new Error(
      'ChatProvider is required'
    );
  }

  return context;
}

export function useChatDispatch() {
  const context = useContext(
    ChatDispatchContext
  );

  if (!context) {
    throw new Error(
      'ChatProvider is required'
    );
  }

  return context;
}

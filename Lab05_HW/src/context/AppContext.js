import { createContext } from 'react';

export const ThemeStateContext = createContext(null);
export const ThemeDispatchContext = createContext(null);

export const EvidenceStateContext = createContext(null);
export const EvidenceDispatchContext = createContext(null);

export { ChatStateContext, ChatDispatchContext } from './ChatContext.js';

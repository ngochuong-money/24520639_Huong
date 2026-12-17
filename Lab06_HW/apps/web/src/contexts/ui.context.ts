import { createContext } from 'react';

import type { Dispatch } from 'react';

import type {
  UIAction,
  UIState,
} from './ui.types';

export const UIStateContext =
  createContext<UIState | null>(null);

export const UIDispatchContext =
  createContext<Dispatch<UIAction> | null>(null);

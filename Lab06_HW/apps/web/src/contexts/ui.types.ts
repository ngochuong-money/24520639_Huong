export type Theme = 'dark' | 'light';

export interface UIState {
  theme: Theme;
}

export type UIAction =
  | { type: 'SET_THEME'; payload: Theme }
  | { type: 'TOGGLE_THEME' };

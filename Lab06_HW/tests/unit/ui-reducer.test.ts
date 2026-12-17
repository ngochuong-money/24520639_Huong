import { describe, expect, it } from 'vitest';

import {
  initialUIState,
  uiReducer,
} from '../../apps/web/src/contexts/ui.reducer.js';

describe('Shared UI reducer', () => {
  it('uses the dark theme by default', () => {
    expect(initialUIState.theme).toBe('dark');
  });

  it('changes the theme immutably', () => {
    const nextState = uiReducer(initialUIState, {
      type: 'SET_THEME',
      payload: 'light',
    });

    expect(nextState.theme).toBe('light');

    expect(initialUIState.theme).toBe('dark');

    expect(nextState).not.toBe(initialUIState);
  });

  it('toggles between dark and light themes', () => {
    const lightState = uiReducer(initialUIState, {
      type: 'TOGGLE_THEME',
    });

    const darkState = uiReducer(lightState, {
      type: 'TOGGLE_THEME',
    });

    expect(lightState.theme).toBe('light');

    expect(darkState.theme).toBe('dark');
  });

  it('returns the existing state for an unchanged theme', () => {
    const result = uiReducer(initialUIState, {
      type: 'SET_THEME',
      payload: 'dark',
    });

    expect(result).toBe(initialUIState);
  });
});

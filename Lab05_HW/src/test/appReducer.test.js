import { describe, it, expect } from 'vitest';
import {
  themeReducer,
  evidenceReducer,
  chatReducer,
  initialEvidenceState,
  initialChatState,
} from '../context/appReducer.js';

describe('Theme reducer', () => {
  it('toggles dark theme to light', () => {
    expect(
      themeReducer('dark', { type: 'TOGGLE_THEME' })
    ).toBe('light');
  });

  it('preserves state for unknown actions', () => {
    expect(
      themeReducer('dark', { type: 'UNKNOWN' })
    ).toBe('dark');
  });
});

describe('Evidence reducer', () => {
  it('keeps endorsement counters immutable and ignores older lower totals', () => {
    const reel = Object.freeze({ _id: 'reel-1', endorsements: 5 });
    const previous = Object.freeze({ ...initialEvidenceState, evidenceList: Object.freeze([reel]) });
    const newer = evidenceReducer(previous, { type: 'UPDATE_ENDORSEMENTS', payload: { reelId: 'reel-1', endorsements: 8 } });
    const older = evidenceReducer(newer, { type: 'UPDATE_ENDORSEMENTS', payload: { reelId: 'reel-1', endorsements: 6 } });
    expect(reel.endorsements).toBe(5);
    expect(older.evidenceList[0].endorsements).toBe(8);
    expect(newer).not.toBe(previous);
  });
  it('updates evidence without mutating previous state', () => {
    const previous = Object.freeze({
      ...initialEvidenceState,
      evidenceList: Object.freeze([]),
    });

    const next = evidenceReducer(previous, {
      type: 'SET_EVIDENCE',
      payload: [{ _id: 'reel-1' }],
    });

    expect(next.evidenceList).toHaveLength(1);
    expect(previous.evidenceList).toHaveLength(0);
    expect(next).not.toBe(previous);
  });

  it('resets pagination when filters change', () => {
    const previous = {
      ...initialEvidenceState,
      currentPage: 3,
    };

    const next = evidenceReducer(previous, {
      type: 'SET_FILTER_TAG',
      payload: 'Himass',
    });

    expect(next.currentPage).toBe(1);
    expect(next.filterTag).toBe('Himass');
  });

  it('preserves state for unknown actions', () => {
    expect(
      evidenceReducer(initialEvidenceState, {
        type: 'UNKNOWN',
      })
    ).toBe(initialEvidenceState);
  });
});

describe('Chat reducer', () => {
  it('switches rooms immutably', () => {
    const next = chatReducer(initialChatState, {
      type: 'SET_ACTIVE_ROOM',
      payload: 'hen-ho-nhung-khong-yeu',
    });

    expect(next.activeRoom).toBe(
      'hen-ho-nhung-khong-yeu'
    );

    expect(initialChatState.activeRoom).toBe(
      'community-appeal-hub'
    );
  });

  it('deduplicates incoming messages', () => {
    const action = {
      type: 'APPEND_MESSAGE',
      payload: {
        roomId: 'community-appeal-hub',
        message: {
          _id: 'message-1',
          messageContent: 'Hello',
        },
      },
    };

    const first = chatReducer(initialChatState, action);
    const second = chatReducer(first, action);

    expect(
      second.messagesByRoom['community-appeal-hub']
    ).toHaveLength(1);

    expect(second).toBe(first);
  });

  it('produces deterministic transitions', () => {
    const action = {
      type: 'SET_ACTIVE_ROOM',
      payload: 'hen-ho-nhung-khong-yeu',
    };

    expect(
      chatReducer(initialChatState, action)
    ).toEqual(
      chatReducer(initialChatState, action)
    );
  });
});

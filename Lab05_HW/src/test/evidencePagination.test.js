import { describe, it, expect } from 'vitest';

import {
  deriveEvidencePage,
} from '../utils/evidencePagination.js';

const evidence = [
  { _id: '1', playerTag: 'Himass', stage: 'Day 1' },
  { _id: '2', playerTag: 'TanVuu', stage: 'Day 1' },
  { _id: '3', playerTag: 'Himass', stage: 'Day 2' },
  { _id: '4', playerTag: 'TanVuu', stage: 'Day 2' },
];

describe('Evidence filtering and pagination', () => {
  it('filters by player', () => {
    const result = deriveEvidencePage(
      evidence, 'Himass', '', 1, 12
    );

    expect(result.totalItems).toBe(2);
  });

  it('filters by stage', () => {
    const result = deriveEvidencePage(
      evidence, '', 'Day 1', 1, 12
    );

    expect(result.totalItems).toBe(2);
  });

  it('combines player and stage filters', () => {
    const result = deriveEvidencePage(
      evidence, 'Himass', 'Day 2', 1, 12
    );

    expect(result.visibleItems[0]._id).toBe('3');
  });

  it('returns the correct page', () => {
    const result = deriveEvidencePage(
      evidence, '', '', 2, 2
    );

    expect(result.visibleItems.map(item => item._id))
      .toEqual(['3', '4']);
  });

  it('handles empty datasets', () => {
    const result = deriveEvidencePage([], '', '', 1, 12);

    expect(result.visibleItems).toEqual([]);
    expect(result.totalPages).toBe(0);
  });

  it('clamps pages when datasets shrink', () => {
    const result = deriveEvidencePage(
      evidence.slice(0, 1), '', '', 5, 2
    );

    expect(result.safePage).toBe(1);
    expect(result.visibleItems).toHaveLength(1);
  });

  it('handles invalid page values', () => {
    const result = deriveEvidencePage(
      evidence, '', '', -2, 2
    );

    expect(result.safePage).toBe(1);
  });

  it('does not mutate source data', () => {
    const frozen = Object.freeze([...evidence]);

    deriveEvidencePage(frozen, 'Himass', '', 1, 2);

    expect(frozen).toEqual(evidence);
  });
});

import { describe, it, expect } from 'vitest';
import { getSyncStatus } from '../utils/telemetry.js';

describe('Telemetry sync thresholds', () => {
  it.each([0, 12, 20, -20])(
    'classifies %s ms as NOMINAL',
    (value) => {
      expect(getSyncStatus(value)).toBe('NOMINAL');
    }
  );

  it.each([20.01, 35, 50, -50])(
    'classifies %s ms as MARGINAL',
    (value) => {
      expect(getSyncStatus(value)).toBe('MARGINAL');
    }
  );

  it.each([50.01, 100, -100])(
    'classifies %s ms as DESYNC',
    (value) => {
      expect(getSyncStatus(value)).toBe('DESYNC');
    }
  );

  it.each([null, undefined, NaN, Infinity, '12'])(
    'classifies invalid value %s as UNKNOWN',
    (value) => {
      expect(getSyncStatus(value)).toBe('UNKNOWN');
    }
  );
});

import { describe, expect, it } from 'vitest';
import {
  healthResponseSchema,
} from '../../packages/shared/src/schemas/health.schema.js';

describe('Health response schema', () => {
  it('accepts a valid health response', () => {
    const result = healthResponseSchema.safeParse({
      status: 'ok',
      service: 's3t-pulse-api',
      timestamp: new Date().toISOString(),
    });

    expect(result.success).toBe(true);
  });

  it('rejects an invalid status', () => {
    const result = healthResponseSchema.safeParse({
      status: 'invalid',
      service: 's3t-pulse-api',
      timestamp: new Date().toISOString(),
    });

    expect(result.success).toBe(false);
  });

  it('rejects an invalid timestamp', () => {
    const result = healthResponseSchema.safeParse({
      status: 'ok',
      service: 's3t-pulse-api',
      timestamp: 'invalid-date',
    });

    expect(result.success).toBe(false);
  });
});

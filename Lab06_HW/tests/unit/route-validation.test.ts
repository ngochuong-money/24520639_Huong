import { describe, expect, it } from 'vitest';

import {
  dossierIdSchema,
} from '../../apps/web/src/utils/route-validation.js';

describe('Dossier route validation', () => {
  it('accepts a valid MongoDB identifier', () => {
    expect(
      dossierIdSchema.safeParse(
        '507f1f77bcf86cd799439011',
      ).success,
    ).toBe(true);
  });

  it.each([
    '',
    'invalid',
    '../secret',
    '<script>',
    '123',
  ])('rejects invalid identifier: %s', (value) => {
    expect(
      dossierIdSchema.safeParse(value).success,
    ).toBe(false);
  });
});

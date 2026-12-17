import {
  describe,
  expect,
  it,
} from 'vitest';

function luminance(hex: string): number {
  const value = hex.replace('#', '');

  const channels = [0, 2, 4].map(
    (offset) => {
      const channel =
        parseInt(
          value.slice(offset, offset + 2),
          16,
        ) / 255;

      return channel <= 0.04045
        ? channel / 12.92
        : Math.pow(
            (channel + 0.055) / 1.055,
            2.4,
          );
    },
  );

  const [red, green, blue] = channels;

  if (
    red === undefined ||
    green === undefined ||
    blue === undefined
  ) {
    throw new Error('Invalid color');
  }

  return (
    0.2126 * red +
    0.7152 * green +
    0.0722 * blue
  );
}

function contrastRatio(
  foreground: string,
  background: string,
): number {
  const first = luminance(foreground);

  const second = luminance(background);

  return (
    (Math.max(first, second) + 0.05) /
    (Math.min(first, second) + 0.05)
  );
}

describe('Theme text contrast', () => {
  it.each([
    ['Dark text', '#f1f5f9', '#0b1120'],
    ['Dark muted', '#b6c3d5', '#131d30'],
    ['Dark primary', '#93c5fd', '#131d30'],
    ['Dark success', '#86efac', '#131d30'],
    ['Dark error', '#fda4af', '#131d30'],
    ['Dark active', '#dbeafe', '#1e3a5f'],
    ['Light text', '#0f172a', '#f1f5f9'],
    ['Light muted', '#475569', '#ffffff'],
    ['Light primary', '#1d4ed8', '#ffffff'],
    ['Light success', '#166534', '#ffffff'],
    ['Light error', '#b91c1c', '#ffffff'],
    ['Light active', '#1e3a8a', '#dbeafe'],
    ['Primary button', '#ffffff', '#1d4ed8'],
  ])(
    '%s meets 4.5:1',
    (_name, foreground, background) => {
      expect(
        contrastRatio(foreground, background),
      ).toBeGreaterThanOrEqual(4.5);
    },
  );
});

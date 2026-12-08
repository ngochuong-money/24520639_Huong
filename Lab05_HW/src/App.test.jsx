import { StrictMode } from 'react';
import { afterEach, expect, test, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import App from './App.jsx';

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

test('shows connection success only after a successful health response', async () => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
    ok: true,
    json: async () => ({ success: true, data: { status: 'ok' } }),
  }));

  render(<App />);
  expect(screen.getByRole('status')).toHaveTextContent('Checking backend connection...');
  expect(await screen.findByText('Backend connected successfully')).toBeVisible();
});

test.each([
  { label: 'HTTP failure', ok: false, body: null },
  { label: 'invalid response', ok: true, body: { success: true } },
])('shows unavailable for $label', async ({ ok, body }) => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok, json: async () => body }));
  render(<App />);
  expect(await screen.findByText('Backend connection unavailable')).toBeVisible();
});

test('aborts obsolete health requests during StrictMode cleanup and unmount', () => {
  const signals = [];
  vi.stubGlobal('fetch', vi.fn((_url, { signal }) => {
    signals.push(signal);
    return new Promise((_resolve, reject) => {
      signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')));
    });
  }));

  const { unmount } = render(<StrictMode><App /></StrictMode>);
  expect(signals).toHaveLength(2);
  expect(signals[0].aborted).toBe(true);
  expect(signals[1].aborted).toBe(false);
  unmount();
  expect(signals.every(signal => signal.aborted)).toBe(true);
});

import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import CopilotPage from '../pages/CopilotPage.jsx';
import { registerEvidenceTools } from '../webmcp/registerEvidenceTools.js';

vi.mock('../context/useAuth.js', () => ({ useAuthState: () => ({ user: null, loading: false }) }));
vi.mock('../webmcp/registerEvidenceTools.js', () => ({ registerEvidenceTools: vi.fn() }));
const id = '507f1f77bcf86cd799439011';
const list = { success: true, data: [{ _id: id, playerTag: 'Himass', title: 'Reference' }] };
const telemetry = { success: true, data: { reelId: id, playerTag: 'Himass', title: 'Reference',
  fps: null, verticalRecoilDeg: null, syncOffsetMs: null, regionalVariance: null,
  verificationStatus: 'unverified', provenance: { sourceUrl: 'https://example.com/source',
    measurementMethod: 'Not measured', verificationStatus: 'unverified' } } };
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.clearAllMocks(); });
describe('Copilot manual interface', () => {
  it('retains manual analysis when native registration fails', async () => {
    const dispose = vi.fn();
    registerEvidenceTools.mockImplementation(() => ({ supported: true, ready: Promise.reject(new Error('Native failure')), dispose }));
    vi.stubGlobal('fetch', vi.fn(async url => ({ ok: true, status: 200, json: async () => url.endsWith('/reels') ? list : telemetry })));
    const view = render(<CopilotPage />);
    await screen.findByText('WebMCP unavailable', { exact: false });
    await waitFor(() => expect(screen.getByRole('button', { name: 'Analyze telemetry' }).disabled).toBe(false));
    fireEvent.click(screen.getByRole('button', { name: 'Analyze telemetry' }));
    await screen.findByText('Analysis completed.');
    expect(screen.getAllByText('Unavailable').length).toBe(4);
    expect(screen.getByText('Verification: UNVERIFIED')).toBeTruthy();
    view.unmount(); expect(dispose).toHaveBeenCalledOnce();
  });
  it('aborts a pending analysis and registry when leaving Copilot', async () => {
    const dispose = vi.fn(); let querySignal;
    registerEvidenceTools.mockImplementation(() => ({ supported: false, ready: Promise.resolve(false), dispose }));
    vi.stubGlobal('fetch', vi.fn(async (url, { signal }) => {
      if (url.endsWith('/reels')) return { ok: true, json: async () => list };
      querySignal = signal;
      return new Promise((resolve, reject) => signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), { once: true }));
    }));
    const view = render(<CopilotPage />);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Analyze telemetry' }).disabled).toBe(false));
    fireEvent.click(screen.getByRole('button', { name: 'Analyze telemetry' }));
    expect(querySignal.aborted).toBe(false);
    view.unmount();
    expect(querySignal.aborted).toBe(true); expect(dispose).toHaveBeenCalledOnce();
  });
});

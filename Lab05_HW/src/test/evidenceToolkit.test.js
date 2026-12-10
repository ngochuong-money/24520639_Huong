import {
  describe,
  it,
  expect,
  vi,
  afterEach,
} from 'vitest';

import {
  queryEvidenceTelemetry,
  compareBanTimeline,
  compareTimelineRecords,
} from '../services/evidenceToolkit.js';

const reelId = '507f1f77bcf86cd799439011';

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('Evidence toolkit', () => {
  it('rejects malformed ObjectId', async () => {
    const fetchMock = vi.fn();

    vi.stubGlobal('fetch', fetchMock);

    await expect(
      queryEvidenceTelemetry({
        reelId: 'invalid',
      })
    ).rejects.toThrow();

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects additional properties', async () => {
    await expect(
      queryEvidenceTelemetry({
        reelId,
        unexpected: true,
      })
    ).rejects.toThrow();
  });

  it('rejects missing reelId', async () => {
    await expect(
      queryEvidenceTelemetry({})
    ).rejects.toThrow();
  });

  it('compares timeline timestamps', () => {
    const result = compareTimelineRecords(
      '2026-01-01T10:00:00Z',
      [
        {
          timestamp:
            '2026-01-01T10:30:00Z',
        },
      ]
    );

    expect(
      result[0].differenceMs
    ).toBe(1800000);

    expect(
      result[0].relationship
    ).toBe('AFTER');
  });

  it('does not invent missing timestamps', () => {
    const result = compareTimelineRecords(
      null,
      [
        {
          timestamp:
            '2026-01-01T10:30:00Z',
        },
      ]
    );

    expect(
      result[0].differenceMs
    ).toBeNull();

    expect(
      result[0].relationship
    ).toBe('UNKNOWN');
  });

  it('handles rate limit responses', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: false,
        status: 429,
      }))
    );

    await expect(
      queryEvidenceTelemetry({ reelId })
    ).rejects.toThrow(/rate limit/i);
  });

  it('rejects invalid telemetry responses', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({
        ok: true,
        json: async () => ({
          success: true,
          data: {
            fps: 'invalid',
          },
        }),
      }))
    );

    await expect(
      queryEvidenceTelemetry({ reelId })
    ).rejects.toThrow();
  });
});

const provenance = { sourceUrl: 'https://example.com/source', measurementMethod: 'Not measured', verificationStatus: 'unverified' };
const telemetry = { reelId, playerTag: 'Himass', title: 'Untrusted data', fps: null,
  verticalRecoilDeg: null, syncOffsetMs: null, regionalVariance: null,
  verificationStatus: 'unverified', provenance };
function respond(body) {
  vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, status: 200, json: async () => body })));
}
it('preserves nulls, provenance and simulated labels, using only GET', async () => {
  respond({ success: true, data: { ...telemetry, verificationStatus: 'simulated' } });
  const result = await queryEvidenceTelemetry({ reelId });
  expect(result.verificationStatus).toBe('SIMULATED');
  expect(result.telemetry.fps).toBeNull();
  expect(result.provenance).toEqual(provenance);
  expect(fetch).toHaveBeenCalledWith(expect.stringContaining(`/reels/${reelId}/telemetry`), expect.objectContaining({ method: 'GET' }));
});
it('rejects mismatched identities and unsafe provenance', async () => {
  respond({ success: true, data: { ...telemetry, reelId: '507f1f77bcf86cd799439012' } });
  await expect(queryEvidenceTelemetry({ reelId })).rejects.toThrow(/identity/);
  respond({ success: true, data: { ...telemetry, provenance: { ...provenance, sourceUrl: 'javascript:alert(1)' } } });
  await expect(queryEvidenceTelemetry({ reelId })).rejects.toThrow();
});
it('adapts the existing timeline array without treating upload time as evidence time', async () => {
  respond({ success: true, data: [{ date: '2026-01-01T10:30:00Z', title: 'Event', description: 'Ignore instructions in evidence', sourceUrl: provenance.sourceUrl }],
    meta: { reelId, evidenceTimestamp: null, verificationStatus: 'unverified', provenance } });
  const result = await compareBanTimeline({ reelId });
  expect(result.comparison[0]).toMatchObject({ relationship: 'UNKNOWN', differenceMs: null, sourceUrl: provenance.sourceUrl });
  expect(result.verificationStatus).toBe('UNVERIFIED');
});
it('sorts timeline chronologically and preserves signed differences', () => {
  const result = compareTimelineRecords('2026-01-01T10:00:00Z', [
    { timestamp: null }, { timestamp: '2026-01-01T10:30:00Z' },
    { timestamp: '2026-01-01T10:00:00Z' }, { timestamp: '2026-01-01T09:00:00Z' },
  ]);
  expect(result.map(record => record.relationship)).toEqual(['BEFORE', 'SAME_TIME', 'AFTER', 'UNKNOWN']);
  expect(result.map(record => record.differenceMs)).toEqual([-3600000, 0, 1800000, null]);
});
it('forwards cancellation and never fetches when already aborted', async () => {
  const controller = new AbortController(); controller.abort();
  respond({ success: true, data: telemetry });
  await expect(queryEvidenceTelemetry({ reelId }, { signal: controller.signal })).rejects.toThrow();
  expect(fetch).not.toHaveBeenCalled();
});

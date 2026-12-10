import { z } from 'zod';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v2';
const objectId = z.string().regex(/^[a-fA-F0-9]{24}$/);
export const evidenceInputSchema = z.object({ reelId: objectId }).strict();
const timestamp = z.string().datetime({ offset: true });
const httpsUrl = z.string().url().refine(value => new URL(value).protocol === 'https:');
const status = z.enum(['verified', 'unverified', 'simulated']);
const provenanceSchema = z.object({
  sourceUrl: httpsUrl,
  measurementMethod: z.string(),
  verificationStatus: status,
});
const telemetrySchema = z.object({
  reelId: objectId,
  playerTag: z.enum(['Himass', 'TanVuu']),
  title: z.string(),
  fps: z.number().finite().nonnegative().nullable(),
  verticalRecoilDeg: z.number().finite().nullable(),
  syncOffsetMs: z.number().finite().nullable(),
  regionalVariance: z.number().finite().nonnegative().nullable(),
  verificationStatus: status,
  provenance: provenanceSchema,
});
const recordSchema = z.object({
  date: timestamp.nullable(),
  title: z.string(),
  description: z.string(),
  sourceUrl: httpsUrl,
});
const metaSchema = z.object({
  reelId: objectId,
  evidenceTimestamp: timestamp.nullable(),
  verificationStatus: status,
  provenance: provenanceSchema,
});

async function requestEvidence(path, signal) {
  signal?.throwIfAborted();
  const response = await fetch(`${API_URL}${path}`, {
    method: 'GET', headers: { Accept: 'application/json' }, signal,
  });
  if (response.status === 429) throw new Error('Evidence API rate limit exceeded. Try again later.');
  if (response.status === 404) throw new Error('Evidence record not found.');
  if (!response.ok) throw new Error(`Evidence request failed (${response.status}).`);
  const body = await response.json();
  signal?.throwIfAborted();
  return body;
}
function checkIdentity(actual, expected) {
  if (actual.toLowerCase() !== expected.toLowerCase()) throw new Error('Evidence identity mismatch.');
}
function verification(data) {
  // A contradictory source status must never upgrade an unverified record.
  const states = [data.verificationStatus, data.provenance.verificationStatus];
  return states.includes('simulated') ? 'SIMULATED'
    : states.every(value => value === 'verified') ? 'VERIFIED' : 'UNVERIFIED';
}
export async function queryEvidenceTelemetry(input, { signal } = {}) {
  const { reelId } = evidenceInputSchema.parse(input);
  const body = z.object({ success: z.literal(true), data: telemetrySchema }).parse(
    await requestEvidence(`/reels/${reelId}/telemetry`, signal)
  );
  const data = body.data;
  checkIdentity(data.reelId, reelId);
  return {
    reelId: data.reelId, playerTag: data.playerTag, title: data.title,
    telemetry: { fps: data.fps, verticalRecoilDeg: data.verticalRecoilDeg,
      syncOffsetMs: data.syncOffsetMs, regionalVariance: data.regionalVariance },
    verificationStatus: verification(data), provenance: data.provenance,
    disclaimer: 'Telemetry alone does not establish misconduct.',
  };
}
export function compareTimelineRecords(evidenceTimestamp, records) {
  const evidenceTime = evidenceTimestamp ? Date.parse(evidenceTimestamp) : NaN;
  return records.map(record => {
    const eventTime = record.timestamp ? Date.parse(record.timestamp) : NaN;
    const known = Number.isFinite(evidenceTime) && Number.isFinite(eventTime);
    const differenceMs = known ? eventTime - evidenceTime : null;
    return { ...record, differenceMs, relationship: !known ? 'UNKNOWN'
      : differenceMs > 0 ? 'AFTER' : differenceMs < 0 ? 'BEFORE' : 'SAME_TIME' };
  }).sort((a, b) => {
    const time = value => Number.isFinite(Date.parse(value)) ? Date.parse(value) : Infinity;
    return (time(a.timestamp) - time(b.timestamp)) || 0;
  });
}
export async function compareBanTimeline(input, { signal } = {}) {
  const { reelId } = evidenceInputSchema.parse(input);
  const body = z.object({ success: z.literal(true), data: z.array(recordSchema), meta: metaSchema }).parse(
    await requestEvidence(`/reels/${reelId}/ban-timeline`, signal)
  );
  checkIdentity(body.meta.reelId, reelId);
  return {
    reelId: body.meta.reelId, evidenceTimestamp: body.meta.evidenceTimestamp,
    verificationStatus: verification(body.meta), provenance: body.meta.provenance,
    comparison: compareTimelineRecords(body.meta.evidenceTimestamp,
      body.data.map(record => ({ ...record, timestamp: record.date }))),
    disclaimer: 'Chronological relationships do not establish causation or misconduct.',
  };
}

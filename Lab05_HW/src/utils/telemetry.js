export const SYNC_THRESHOLDS = Object.freeze({
  nominal: 20,
  marginal: 50,
});

export function getSyncStatus(syncOffsetMs) {
  if (
    typeof syncOffsetMs !== 'number' ||
    !Number.isFinite(syncOffsetMs)
  ) {
    return 'UNKNOWN';
  }

  const offset = Math.abs(syncOffsetMs);

  if (offset <= SYNC_THRESHOLDS.nominal) {
    return 'NOMINAL';
  }

  if (offset <= SYNC_THRESHOLDS.marginal) {
    return 'MARGINAL';
  }

  return 'DESYNC';
}

export function formatMetric(value, unit = '', digits = 2) {
  if (
    typeof value !== 'number' ||
    !Number.isFinite(value)
  ) {
    return '—';
  }

  return `${Number(value.toFixed(digits))}${unit}`;
}

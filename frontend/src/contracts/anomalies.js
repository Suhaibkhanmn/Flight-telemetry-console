export function normalizeAnomaly(raw) {
  if (!raw || typeof raw !== 'object') return null;

  const a = {
    timestamp: typeof raw.timestamp === 'string' ? raw.timestamp : null,
    anomaly_type: raw.anomaly_type ?? raw.type ?? 'UNKNOWN',
    telemetry_id: typeof raw.telemetry_id === 'number' ? raw.telemetry_id : null,
  };

  if (!a.timestamp) return null;
  return a;
}

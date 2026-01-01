function toNum(v) {
  const n = typeof v === 'string' ? Number(v) : v;
  return typeof n === 'number' && Number.isFinite(n) ? n : NaN;
}

export function normalizeTelemetry(raw) {
  if (!raw || typeof raw !== 'object') return null;

  const t = {
    timestamp: typeof raw.timestamp === 'string' ? raw.timestamp : null,
    lat: toNum(raw.lat),
    lon: toNum(raw.lon),
    altitude_m: toNum(raw.altitude_m),
    speed_kmh: toNum(raw.speed_kmh),
    battery_pct: toNum(raw.battery_pct),
    battery_temp_c: toNum(raw.battery_temp_c),
    flight_phase: typeof raw.flight_phase === 'string' ? raw.flight_phase : 'UNKNOWN',
    system_status: typeof raw.system_status === 'string' ? raw.system_status : 'OK',
    flight_id: toNum(raw.flight_id),
  };

  if (!t.timestamp || !isFinite(t.lat) || !isFinite(t.lon)) {
    return null;
  }

  return t;
}

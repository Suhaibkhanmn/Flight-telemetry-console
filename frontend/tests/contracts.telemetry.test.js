import { describe, it, expect } from 'vitest';
import { normalizeTelemetry } from '../src/contracts/telemetry';

describe('normalizeTelemetry', () => {
  it('returns null for invalid input', () => {
    expect(normalizeTelemetry(null)).toBeNull();
    expect(normalizeTelemetry(undefined)).toBeNull();
    expect(normalizeTelemetry({})).toBeNull();
    expect(normalizeTelemetry('not an object')).toBeNull();
  });

  it('normalizes numbers and requires timestamp+lat+lon', () => {
    const t = normalizeTelemetry({
      timestamp: '2025-01-01T00:00:00Z',
      lat: '12.97',
      lon: '77.59',
      altitude_m: '1000',
      speed_kmh: 120,
      battery_pct: '99.5',
      battery_temp_c: '35.2',
      flight_phase: 'CRUISE',
      system_status: 'OK',
    });

    expect(t).not.toBeNull();
    expect(t.lat).toBeCloseTo(12.97);
    expect(t.lon).toBeCloseTo(77.59);
    expect(t.altitude_m).toBeCloseTo(1000);
    expect(t.speed_kmh).toBe(120);
    expect(t.battery_pct).toBeCloseTo(99.5);
    expect(t.battery_temp_c).toBeCloseTo(35.2);
    expect(t.flight_phase).toBe('CRUISE');
    expect(t.system_status).toBe('OK');
  });

  it('drops malformed packets missing required fields', () => {
    expect(normalizeTelemetry({ timestamp: 'x', lat: 10 })).toBeNull(); // missing lon
    expect(normalizeTelemetry({ lat: 10, lon: 20 })).toBeNull(); // missing timestamp
    expect(normalizeTelemetry({ timestamp: '2025-01-01T00:00:00Z', lat: 'invalid', lon: 20 })).toBeNull(); // invalid lat
  });

  it('handles missing optional fields gracefully', () => {
    const t = normalizeTelemetry({
      timestamp: '2025-01-01T00:00:00Z',
      lat: 12.97,
      lon: 77.59,
      // missing altitude_m, speed_kmh, etc.
    });

    expect(t).not.toBeNull();
    expect(t.altitude_m).toBeNaN();
    expect(t.flight_phase).toBe('UNKNOWN');
    expect(t.system_status).toBe('OK');
  });
});

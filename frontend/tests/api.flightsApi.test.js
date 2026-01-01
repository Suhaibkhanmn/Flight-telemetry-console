import { describe, it, expect, vi, beforeEach } from 'vitest';
import { flightsApi } from '../src/api/flightsApi';
import * as httpModule from '../src/api/http';

// Mock the http module
vi.mock('../src/api/http', () => ({
  httpJson: vi.fn(),
}));

describe('flightsApi', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('getFlights calls correct endpoint', async () => {
    const mockFlights = [
      { id: 1, name: 'Test Flight', start_time: '2025-01-01T00:00:00Z', end_time: null },
    ];
    httpModule.httpJson.mockResolvedValue(mockFlights);

    const result = await flightsApi.getFlights();

    expect(httpModule.httpJson).toHaveBeenCalledWith('/api/flights');
    expect(result).toEqual(mockFlights);
  });

  it('getTelemetry calls correct endpoint with flightId', async () => {
    const mockTelemetry = [
      { timestamp: '2025-01-01T00:00:00Z', lat: 12.97, lon: 77.59, altitude_m: 1000 },
    ];
    httpModule.httpJson.mockResolvedValue(mockTelemetry);

    const result = await flightsApi.getTelemetry(123);

    expect(httpModule.httpJson).toHaveBeenCalledWith('/api/flights/123/telemetry');
    expect(result).toEqual(mockTelemetry);
  });

  it('getAnomalies calls correct endpoint with flightId', async () => {
    const mockAnomalies = [
      { anomaly_type: 'BATTERY_LOW', timestamp: '2025-01-01T00:00:00Z', telemetry_id: 456 },
    ];
    httpModule.httpJson.mockResolvedValue(mockAnomalies);

    const result = await flightsApi.getAnomalies(123);

    expect(httpModule.httpJson).toHaveBeenCalledWith('/api/flights/123/anomalies');
    expect(result).toEqual(mockAnomalies);
  });

  it('handles errors from httpJson', async () => {
    const error = new Error('HTTP 500: Internal Server Error');
    httpModule.httpJson.mockRejectedValue(error);

    await expect(flightsApi.getFlights()).rejects.toThrow('HTTP 500: Internal Server Error');
  });
});

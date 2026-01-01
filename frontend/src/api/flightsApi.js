import { httpJson } from './http';

const API_BASE = import.meta.env.VITE_API_BASE || '/api';

export const flightsApi = {
  getFlights() {
    return httpJson(`${API_BASE}/flights`);
  },

  getTelemetry(flightId) {
    return httpJson(`${API_BASE}/flights/${encodeURIComponent(flightId)}/telemetry`);
  },

  getAnomalies(flightId) {
    return httpJson(`${API_BASE}/flights/${encodeURIComponent(flightId)}/anomalies`);
  },

  endFlight(flightId) {
    return httpJson(`${API_BASE}/flights/end?flight_id=${encodeURIComponent(flightId)}`, {
      method: 'POST',
    });
  },
};

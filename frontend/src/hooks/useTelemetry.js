import { useState, useEffect, useRef, useMemo } from 'react';
import { TelemetrySocket } from '../api/telemetrySocket';
import { normalizeTelemetry } from '../contracts/telemetry';
import { flightsApi } from '../api/flightsApi';

const MAX_HISTORY = 500;

export const useTelemetry = ({ maxHistory = 10000, flightId = null } = {}) => {
  const [current, setCurrent] = useState(null);
  const [history, setHistory] = useState([]);
  const [connectionState, setConnectionState] = useState('disconnected');
  const [error, setError] = useState(null);
  const socketRef = useRef(null);
  const historyRef = useRef([]);

  useEffect(() => {
    if (!flightId) {
      historyRef.current = [];
      setHistory([]);
      setCurrent(null);
      return;
    }

    let isSubscribed = true;

    const backfill = async () => {
      try {
        console.log(`[useTelemetry] Syncing full path for flight ${flightId}...`);
        const pastData = await flightsApi.getTelemetry(flightId);

        if (!isSubscribed) return;

        const normalizedPast = pastData.map(normalizeTelemetry).filter(Boolean);
        const filteredPast = normalizedPast.filter(p => p.flight_id === flightId);

        const uniqueMap = new Map();
        filteredPast.forEach(p => uniqueMap.set(p.timestamp, p));
        historyRef.current.forEach(p => uniqueMap.set(p.timestamp, p));

        const sortedUnique = Array.from(uniqueMap.values())
          .sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

        historyRef.current = sortedUnique;
        setHistory(sortedUnique);

        if (sortedUnique.length > 0) {
          setCurrent(sortedUnique[sortedUnique.length - 1]);
        }
      } catch (err) {
        console.error('[useTelemetry] Backfill failed:', err);
      }
    };

    backfill();

    return () => {
      isSubscribed = false;
    };
  }, [flightId]);

  const wsUrl = useMemo(() => {
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const hostname = window.location.hostname === 'localhost' ? '127.0.0.1' : window.location.hostname;
    let url = `${protocol}//${hostname}:8000/ws/telemetry`;
    if (flightId) url += `?flight_id=${flightId}`;
    return url;
  }, [flightId]);

  useEffect(() => {
    const sock = new TelemetrySocket(wsUrl, {
      onTelemetry: (raw) => {
        const normalized = normalizeTelemetry(raw);
        if (!normalized || normalized.flight_id !== flightId) return;

        setCurrent(normalized);

        const nextHistory = [...historyRef.current, normalized];
        historyRef.current = nextHistory;
        setHistory(nextHistory);
      },
      onState: (state) => {
        setConnectionState(state);
        if (state === 'connected') setError(null);
      },
      onError: (e) => {
        setError(e.message || 'Connection Error');
        setConnectionState('disconnected');
      },
    });

    socketRef.current = sock;
    sock.connect();
    return () => sock.disconnect();
  }, [wsUrl, flightId, maxHistory]);

  return { current, history, connectionState, error };
};

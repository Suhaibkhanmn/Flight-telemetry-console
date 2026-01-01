import { useState, useEffect, useRef, useMemo } from 'react';
import { Navigation, Zap, Thermometer, ShieldCheck, AlertTriangle, Plane, Activity, Clock, Terminal as TerminalIcon, Maximize2, Target, Download, Globe, X } from 'lucide-react';
import { useTelemetry } from '../hooks/useTelemetry';
import { flightsApi } from '../api/flightsApi';
import { normalizeTelemetry } from '../contracts/telemetry';
import { TelemetrySocket } from '../api/telemetrySocket';
import { normalizeAnomaly as normalizeAnomalyData } from '../contracts/anomalies';
import { MapView } from '../components/MapView';
import { BatteryChart } from '../components/BatteryChart';
import { AltitudeChart } from '../components/AltitudeChart';
import { FlightPhaseBadge } from '../components/FlightPhaseBadge';
import { AnomalyBanner } from '../components/AnomalyBanner';

const GLOBAL_AIRPORTS = [
  { id: 'LHR', name: 'London Heathrow', lat: 51.4700, lon: -0.4543 },
  { id: 'JFK', name: 'New York JFK', lat: 40.6413, lon: -73.7781 },
  { id: 'DXB', name: 'Dubai Intl', lat: 25.2532, lon: 55.3657 },
  { id: 'SIN', name: 'Singapore Changi', lat: 1.3644, lon: 103.9915 },
  { id: 'HND', name: 'Tokyo Haneda', lat: 35.5494, lon: 139.7798 },
  { id: 'SYD', name: 'Sydney Kingsford', lat: -33.9399, lon: 151.1753 },
  { id: 'CDG', name: 'Paris Charles de Gaulle', lat: 49.0097, lon: 2.5479 },
  { id: 'HKG', name: 'Hong Kong Intl', lat: 22.3080, lon: 113.9185 },
  { id: 'LAX', name: 'Los Angeles Intl', lat: 33.9416, lon: -118.4085 },
  { id: 'FRA', name: 'Frankfurt Airport', lat: 50.0379, lon: 8.5622 },
  { id: 'DEL', name: 'Indira Gandhi Intl', lat: 28.5562, lon: 77.1000 },
  { id: 'BOM', name: 'Mumbai Chhatrapati', lat: 19.0896, lon: 72.8656 },
  { id: 'BLR', name: 'Bengaluru Intl', lat: 13.1986, lon: 77.7066 },
  { id: 'MAA', name: 'Chennai Intl', lat: 12.9944, lon: 80.1806 },
  { id: 'HYD', name: 'Hyderabad Rajiv Gandhi', lat: 17.2403, lon: 78.4294 },
  { id: 'CCU', name: 'Kolkata Netaji Subhas', lat: 22.6547, lon: 88.4467 },
  { id: 'COK', name: 'Cochin Intl', lat: 9.9312, lon: 76.2673 },
  { id: 'AMD', name: 'Ahmedabad Sardar Vallabhbhai', lat: 23.0772, lon: 72.6347 },
  { id: 'PNQ', name: 'Pune', lat: 18.5822, lon: 73.9197 },
  { id: 'GOI', name: 'Goa Dabolim', lat: 15.3808, lon: 73.8314 },
  { id: 'IXC', name: 'Chandigarh', lat: 30.6735, lon: 76.7885 },
  { id: 'JAI', name: 'Jaipur', lat: 26.8242, lon: 75.8012 },
  { id: 'LKO', name: 'Lucknow', lat: 26.7606, lon: 80.8893 },
  { id: 'VNS', name: 'Varanasi', lat: 25.4484, lon: 82.8592 },
  { id: 'PAT', name: 'Patna', lat: 25.5913, lon: 85.0880 },
  { id: 'GAU', name: 'Guwahati', lat: 26.1061, lon: 91.5859 },
  { id: 'TRV', name: 'Thiruvananthapuram', lat: 8.4821, lon: 76.9200 },
  { id: 'IXB', name: 'Bagdogra', lat: 26.6812, lon: 88.3286 },
  { id: 'HAL', name: 'HAL Old Airport', lat: 12.9515, lon: 77.6688 },
  { id: 'NRT', name: 'Tokyo Narita', lat: 35.7720, lon: 140.3929 },
  { id: 'ICN', name: 'Seoul Incheon', lat: 37.4602, lon: 126.4407 },
  { id: 'PEK', name: 'Beijing Capital', lat: 40.0801, lon: 116.5845 },
  { id: 'PVG', name: 'Shanghai Pudong', lat: 31.1434, lon: 121.8052 },
  { id: 'CAN', name: 'Guangzhou Baiyun', lat: 23.3924, lon: 113.2988 },
  { id: 'BKK', name: 'Bangkok Suvarnabhumi', lat: 13.6811, lon: 100.7473 },
  { id: 'KUL', name: 'Kuala Lumpur', lat: 2.7456, lon: 101.7099 },
  { id: 'CGK', name: 'Jakarta Soekarno-Hatta', lat: -6.1256, lon: 106.6558 },
  { id: 'MNL', name: 'Manila Ninoy Aquino', lat: 14.5086, lon: 121.0197 },
  { id: 'DOH', name: 'Doha Hamad', lat: 25.2611, lon: 51.5651 },
  { id: 'AUH', name: 'Abu Dhabi Intl', lat: 24.4330, lon: 54.6511 },
  { id: 'IST', name: 'Istanbul', lat: 41.2753, lon: 28.7519 },
  { id: 'AMS', name: 'Amsterdam Schiphol', lat: 52.3105, lon: 4.7683 },
  { id: 'MAD', name: 'Madrid Barajas', lat: 40.4839, lon: -3.5680 },
  { id: 'FCO', name: 'Rome Fiumicino', lat: 41.8003, lon: 12.2389 },
  { id: 'MUC', name: 'Munich', lat: 48.3538, lon: 11.7861 },
  { id: 'ZUR', name: 'Zurich', lat: 47.4647, lon: 8.5492 },
  { id: 'VIE', name: 'Vienna', lat: 48.1103, lon: 16.5697 },
  { id: 'CPH', name: 'Copenhagen', lat: 55.6180, lon: 12.6500 },
  { id: 'ARN', name: 'Stockholm Arlanda', lat: 59.6519, lon: 17.9186 },
  { id: 'HEL', name: 'Helsinki', lat: 60.3172, lon: 24.9633 },
  { id: 'DUB', name: 'Dublin', lat: 53.4264, lon: -6.2499 },
  { id: 'LIS', name: 'Lisbon', lat: 38.7813, lon: -9.1359 },
  { id: 'ATH', name: 'Athens', lat: 37.9364, lon: 23.9445 },
  { id: 'CAI', name: 'Cairo', lat: 30.1129, lon: 31.4000 },
  { id: 'JNB', name: 'Johannesburg', lat: -26.1392, lon: 28.2460 },
  { id: 'NBO', name: 'Nairobi', lat: -1.3192, lon: 36.9275 },
  { id: 'YYZ', name: 'Toronto Pearson', lat: 43.6772, lon: -79.6306 },
  { id: 'YVR', name: 'Vancouver', lat: 49.1947, lon: -123.1792 },
  { id: 'YUL', name: 'Montreal', lat: 45.4577, lon: -73.7497 },
  { id: 'ORD', name: 'Chicago O\'Hare', lat: 41.9786, lon: -87.9048 },
  { id: 'DFW', name: 'Dallas/Fort Worth', lat: 32.8998, lon: -97.0403 },
  { id: 'ATL', name: 'Atlanta Hartsfield', lat: 33.6407, lon: -84.4277 },
  { id: 'MIA', name: 'Miami Intl', lat: 25.7959, lon: -80.2870 },
  { id: 'SFO', name: 'San Francisco', lat: 37.6213, lon: -122.3790 },
  { id: 'SEA', name: 'Seattle-Tacoma', lat: 47.4502, lon: -122.3088 },
  { id: 'DEN', name: 'Denver', lat: 39.8561, lon: -104.6737 },
  { id: 'BOS', name: 'Boston Logan', lat: 42.3656, lon: -71.0096 },
  { id: 'IAD', name: 'Washington Dulles', lat: 38.9445, lon: -77.4558 },
  { id: 'SLC', name: 'Salt Lake City', lat: 40.7899, lon: -111.9791 },
  { id: 'PHX', name: 'Phoenix Sky Harbor', lat: 33.4342, lon: -112.0116 },
  { id: 'LAS', name: 'Las Vegas', lat: 36.0840, lon: -115.1537 },
  { id: 'MEX', name: 'Mexico City', lat: 19.4363, lon: -99.0721 },
  { id: 'GRU', name: 'São Paulo Guarulhos', lat: -23.4321, lon: -46.4692 },
  { id: 'GIG', name: 'Rio de Janeiro', lat: -22.8089, lon: -43.2436 },
  { id: 'EZE', name: 'Buenos Aires', lat: -34.8222, lon: -58.5358 },
  { id: 'SCL', name: 'Santiago', lat: -33.3930, lon: -70.7858 },
  { id: 'LIM', name: 'Lima', lat: -12.0219, lon: -77.1143 },
  { id: 'BOG', name: 'Bogotá', lat: 4.7016, lon: -74.1469 },
  { id: 'PTY', name: 'Panama City', lat: 9.0714, lon: -79.3835 },
  { id: 'AKL', name: 'Auckland', lat: -37.0082, lon: 174.7850 },
  { id: 'MEL', name: 'Melbourne', lat: -37.6733, lon: 144.8433 },
  { id: 'BNE', name: 'Brisbane', lat: -27.3842, lon: 153.1171 },
  { id: 'PER', name: 'Perth', lat: -31.9403, lon: 115.9669 },
  { id: 'ADL', name: 'Adelaide', lat: -34.9455, lon: 138.5306 },
];

const useFleetTelemetry = (activeFlights) => {
  const [fleet, setFleet] = useState({});
  const socketRef = useRef(null);

  useEffect(() => {
    const wsUrl = `ws://${window.location.hostname === 'localhost' ? '127.0.0.1' : window.location.hostname}:8000/ws/telemetry`;

    const sock = new TelemetrySocket(wsUrl, {
      onTelemetry: (raw) => {
        const normalized = normalizeTelemetry(raw);
        if (!normalized) return;

        setFleet(prev => {
          const existing = prev[normalized.flight_id] || { history: [] };
          return {
            ...prev,
            [normalized.flight_id]: {
              current: normalized,
              history: [...existing.history, normalized]
            }
          };
        });
      },
      onState: () => { },
      onError: () => { },
    });

    socketRef.current = sock;
    sock.connect();
    return () => sock.disconnect();
  }, []);

  useEffect(() => {
    const activeIds = new Set(activeFlights.map(f => f.id));
    setFleet(prev => {
      const next = {};
      Object.keys(prev).forEach(id => {
        if (activeIds.has(Number(id))) next[id] = prev[id];
      });
      return next;
    });
  }, [activeFlights]);

  return fleet;
};

const UTCClock = () => {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-dim)', fontSize: '0.8rem', fontFamily: 'JetBrains Mono' }}>
      <Clock size={14} className="heartbeat" style={{ color: 'var(--accent-cyan)' }} />
      <span>{time.toUTCString().split(' ')[4]} UTC</span>
    </div>
  );
};

const TerminalFeed = ({ packets }) => {
  const scrollRef = useRef(null);
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [packets]);

  return (
    <div className="terminal-feed" ref={scrollRef}>
      <div style={{ position: 'sticky', top: 0, background: 'rgba(0,0,0,0.8)', padding: '2px 5px', fontSize: '0.6rem', color: 'rgba(255,255,255,0.3)', marginBottom: '5px', zIndex: 1, borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
        LIVE TELEMETRY LOG
      </div>
      {packets.slice(-20).map((p, i) => (
        <div key={i} style={{ marginBottom: '2px' }}>
          <span style={{ color: 'rgba(255,255,255,0.2)' }}>[{p.timestamp.split('T')[1].split('.')[0]}]</span>
          <span style={{ color: 'var(--accent-cyan)' }}> {p.flight_phase}</span>:
          ALT {Math.round(p.altitude_m)}m | SPD {Math.round(p.speed_kmh)}kmh | BAT {p.battery_pct}%
        </div>
      ))}
      {packets.length === 0 && <div style={{ color: 'rgba(255,255,255,0.2)' }}>WAITING FOR DATA LINK...</div>}
    </div>
  );
};

export const LiveMission = () => {
  const [activeFlights, setActiveFlights] = useState([]);
  const [selectedFlightId, setSelectedFlightId] = useState(null);
  const [activeAnomalies, setActiveAnomalies] = useState([]);
  const [units, setUnits] = useState('metric');
  const [followMode, setFollowMode] = useState(true);

  const { current, history, connectionState, error } = useTelemetry({ flightId: selectedFlightId });
  const fleet = useFleetTelemetry(activeFlights);

  useEffect(() => {
    const fetchFleet = async () => {
      try {
        const flights = await flightsApi.getFlights();
        const active = flights.filter(f => !f.end_time);
        setActiveFlights(active);

        if (active.length > 0 && !selectedFlightId) {
          setSelectedFlightId(active[0].id);
        } else if (active.length === 0) {
          setSelectedFlightId(null);
        }
      } catch (err) {
        console.error('[LiveMission] Fleet fetch failed:', err);
      }
    };

    fetchFleet();
    const timer = setInterval(fetchFleet, 5000);
    return () => clearInterval(timer);
  }, [selectedFlightId]);

  useEffect(() => {
    if (!selectedFlightId) {
      setActiveAnomalies([]);
      return;
    }

    const fetchAnomalies = async () => {
      try {
        const anomalies = await flightsApi.getAnomalies(selectedFlightId);
        const normalized = anomalies.map(normalizeAnomalyData).filter(Boolean);
        setActiveAnomalies(normalized);
      } catch (err) {
        console.error(`[LiveMission] Anomaly fetch failed:`, err);
      }
    };

    fetchAnomalies();
    const timer = setInterval(fetchAnomalies, 2000);
    return () => clearInterval(timer);
  }, [selectedFlightId]);

  const exportData = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(history));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", `mission_${selectedFlightId}_telemetry.json`);
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
  };

  if (error) {
    return (
      <div className="fade-in" style={{ padding: '2rem' }}>
        <header style={{ marginBottom: '2.5rem' }}>
          <h1 style={{ margin: 0, fontSize: '2.5rem', fontWeight: 700, letterSpacing: '-0.04em', color: 'var(--accent-red)' }}>
            System Offline
          </h1>
          <p style={{ color: 'var(--text-dim)', marginTop: '0.5rem' }}>The telemetry bridge has been interrupted.</p>
        </header>

        <div style={{
          background: 'linear-gradient(145deg, rgba(239, 68, 68, 0.1), rgba(239, 68, 68, 0.05))',
          backdropFilter: 'var(--glass-blur)',
          border: '1px solid rgba(239, 68, 68, 0.2)',
          color: 'var(--accent-red)',
          padding: '2.5rem',
          borderRadius: '16px',
          boxShadow: 'var(--shadow-lg)',
          maxWidth: '800px'
        }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '1.5rem' }}>
            <div style={{ background: 'rgba(239, 68, 68, 0.2)', padding: '1rem', borderRadius: '12px' }}>
              <AlertTriangle size={32} strokeWidth={2.5} />
            </div>
            <div style={{ flex: 1 }}>
              <strong style={{ fontSize: '1.25rem', display: 'block', marginBottom: '0.75rem' }}>Connection Failed</strong>
              <div style={{ fontSize: '1rem', opacity: 0.9, lineHeight: 1.6 }}>{error}</div>

              <div style={{ marginTop: '2rem', padding: '1.5rem', background: 'rgba(0,0,0,0.3)', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.05)' }}>
                <div style={{ fontSize: '0.8rem', fontWeight: 600, marginBottom: '1rem', opacity: 0.6, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
                  Recovery Steps
                </div>
                <ul style={{ margin: 0, paddingLeft: '1.2rem', fontSize: '0.9rem', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <li>Ensure <strong>SkyNet Backend</strong> is active on port 8000</li>
                  <li>Verify network bridge at <a href="http://localhost:8000/api/health" target="_blank" rel="noreferrer" style={{ color: 'var(--accent-blue)', textDecoration: 'none' }}>localhost:8000/api/health</a></li>
                  <li>Check terminal logs for CORS or Port conflicts</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const displayCurrent = selectedFlightId ? current : null;
  const displayHistory = selectedFlightId ? history : [];
  const hasAnomaly = displayCurrent?.system_status && displayCurrent.system_status !== 'OK';

  return (
    <div className="fade-in">
      <header style={{ marginBottom: '2.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', paddingBottom: '1.5rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.25rem' }}>
            <div style={{ background: 'rgba(59, 130, 246, 0.1)', padding: '4px 10px', borderRadius: '4px', border: '1px solid rgba(59, 130, 246, 0.2)' }}>
              <span style={{ fontSize: '0.65rem', fontWeight: 800, color: 'var(--accent-blue)', letterSpacing: '0.2em' }}>MISSION CONTROL</span>
            </div>
            <UTCClock />
          </div>
          <h1 style={{ margin: 0, fontSize: '2rem', fontWeight: 700, letterSpacing: '-0.03em', display: 'flex', alignItems: 'center', gap: '1rem' }}>
            {selectedFlightId ? `ASSET-${selectedFlightId}` : 'No Active Mission'}
            {selectedFlightId && <span style={{ fontSize: '0.9rem', fontWeight: 400, color: 'var(--text-dim)', background: 'rgba(255,255,255,0.05)', padding: '2px 8px', borderRadius: '4px' }}>OPERATIONAL</span>}
          </h1>
        </div>

        <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
          <div className="unit-toggle">
            <button className={`unit-btn ${units === 'metric' ? 'active' : ''}`} onClick={() => setUnits('metric')}>METRIC</button>
            <button className={`unit-btn ${units === 'imperial' ? 'active' : ''}`} onClick={() => setUnits('imperial')}>IMPERIAL</button>
          </div>

          <div style={{
            background: 'var(--bg-glass)',
            backdropFilter: 'var(--glass-blur)',
            padding: '0.6rem 1.25rem',
            borderRadius: '12px',
            border: '1px solid var(--border)',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <div className={`status-indicator ${connectionState === 'connected' ? 'connected' : connectionState === 'connecting' ? 'connecting' : 'disconnected'}`}></div>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-main)', fontWeight: 700, letterSpacing: '0.1em' }}>
                {connectionState === 'connected' ? 'LINK STABLE' : 'LINK LOST'}
              </span>
            </div>
            {connectionState === 'connected' && (
              <div style={{ fontSize: '0.65rem', color: 'var(--accent-green)', fontFamily: 'JetBrains Mono' }}>
                LATENCY: 24ms
              </div>
            )}
          </div>
        </div>
      </header>

      {(() => {
        const flightsWithTelemetry = activeFlights.filter(flight => fleet[flight.id]?.current);
        if (flightsWithTelemetry.length <= 1) return null;
        
        return (
          <div style={{
            display: 'flex',
            gap: '1rem',
            marginBottom: '2rem',
            padding: '0.5rem',
            overflowX: 'auto',
            scrollbarWidth: 'none'
          }}>
            {flightsWithTelemetry.map(flight => (
              <div
                key={flight.id}
                onClick={() => setSelectedFlightId(flight.id)}
                style={{
                  minWidth: '220px',
                  padding: '1rem',
                  borderRadius: '12px',
                  cursor: 'pointer',
                  transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                  background: selectedFlightId === flight.id ? 'rgba(59, 130, 246, 0.1)' : 'var(--bg-glass)',
                  border: '1px solid',
                  borderColor: selectedFlightId === flight.id ? 'var(--accent-blue)' : 'var(--border)',
                  boxShadow: selectedFlightId === flight.id ? '0 0 20px rgba(59, 130, 246, 0.15)' : 'none',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 700, color: selectedFlightId === flight.id ? 'white' : 'var(--text-dim)' }}>
                    {flight.name}
                  </span>
                  {selectedFlightId === flight.id ? (
                    <div className="heartbeat" style={{ width: 10, height: 10, borderRadius: '50%', background: 'var(--accent-blue)', boxShadow: '0 0 10px var(--accent-blue)' }}></div>
                  ) : (
                    <Activity size={14} color="var(--text-muted)" />
                  )}
                </div>
                <span className="badge badge-primary" style={{ fontSize: '0.6rem' }}>ID: {flight.id}</span>
              </div>
            ))}
          </div>
        );
      })()}

      {!displayCurrent ? (
        <div style={{
          textAlign: 'center',
          padding: '8rem 2rem',
          color: 'var(--text-dim)',
          border: '1px dashed var(--border)',
          borderRadius: '20px',
          background: 'rgba(255,255,255,0.01)'
        }}>
          <Plane size={64} style={{ opacity: 0.1, marginBottom: '1.5rem' }} className="heartbeat" />
          <h2 style={{ color: 'var(--text-main)', marginBottom: '0.5rem' }}>Awaiting Asset Link</h2>
          <p style={{ maxWidth: '400px', margin: '0 auto', lineHeight: 1.5, opacity: 0.7 }}>
            {connectionState === 'connecting' ? 'Establishing secure link to flight systems...' :
              activeFlights.length === 0 ? 'No active missions detected. Ready for asset launch.' :
                'Synchronizing with selected asset...'}
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '2rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {(hasAnomaly || activeAnomalies.length > 0) && (
              <div>
                <AnomalyBanner anomalies={activeAnomalies} />
                {hasAnomaly && (
                  <div className="anomaly-banner" style={{ marginTop: '0.75rem' }}>
                    <AlertTriangle size={18} />
                    <span>CRITICAL: System status reporting {displayCurrent.system_status}</span>
                  </div>
                )}
              </div>
            )}

            <div style={{ position: 'relative' }}>
              <div className="map-wrapper" style={{ margin: 0, height: '500px' }}>
                <MapView
                  position={displayCurrent ? [displayCurrent.lat, displayCurrent.lon] : [20, 0]}
                  history={displayHistory}
                  followMode={followMode}
                  fleet={fleet}
                  airports={GLOBAL_AIRPORTS}
                  selectedFlightId={selectedFlightId}
                  onSelectFlight={setSelectedFlightId}
                  currentFlightPhase={displayCurrent?.flight_phase}
                />

                <div style={{ position: 'absolute', top: '1rem', left: '1rem', display: 'flex', flexDirection: 'column', gap: '0.5rem', zIndex: 1000 }}>
                  <button
                    onClick={() => setFollowMode(!followMode)}
                    style={{ background: followMode ? 'var(--accent-blue)' : 'var(--bg-glass)', border: '1px solid var(--border)', color: 'white', padding: '10px', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.75rem', fontWeight: 600, backdropFilter: 'var(--glass-blur)' }}
                  >
                    <Target size={16} /> {followMode ? 'FOLLOW: ON' : 'FOLLOW: OFF'}
                  </button>
                  <button
                    onClick={exportData}
                    style={{ background: 'var(--bg-glass)', border: '1px solid var(--border)', color: 'white', padding: '10px', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.75rem', fontWeight: 600, backdropFilter: 'var(--glass-blur)' }}
                  >
                    <Download size={16} /> EXPORT DATA
                  </button>
                </div>

                <div style={{
                  position: 'absolute',
                  bottom: '1.5rem',
                  right: '1.5rem',
                  background: 'var(--bg-glass)',
                  backdropFilter: 'var(--glass-blur)',
                  padding: '0.75rem 1.25rem',
                  borderRadius: '10px',
                  border: '1px solid var(--border)',
                  zIndex: 1000,
                  fontSize: '0.85rem',
                  fontFamily: 'JetBrains Mono',
                  color: 'var(--accent-cyan)',
                  boxShadow: '0 0 15px rgba(0,0,0,0.5)'
                }}>
                  POS: {displayCurrent.lat.toFixed(6)}N, {displayCurrent.lon.toFixed(6)}E
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
              <div className="status-card" style={{ height: '300px', display: 'flex', flexDirection: 'column', padding: '1.5rem', border: '1px solid rgba(59, 130, 246, 0.2)', boxShadow: '0 0 20px rgba(0,0,0,0.3)', backgroundImage: 'radial-gradient(rgba(59, 130, 246, 0.03) 1px, transparent 1px)', backgroundSize: '20px 20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                  <div style={{ fontSize: '0.7rem', fontWeight: 800, color: 'var(--text-muted)', letterSpacing: '0.15em', textTransform: 'uppercase' }}>ALTITUDE PROFILE</div>
                  <div style={{ width: 40, height: 2, background: 'var(--accent-blue)', opacity: 0.5 }}></div>
                </div>
                <div style={{ flex: 1 }}>
                  <AltitudeChart data={displayHistory} />
                </div>
              </div>
              <div className="status-card" style={{ height: '300px', display: 'flex', flexDirection: 'column', padding: '1.5rem', border: '1px solid rgba(245, 158, 11, 0.2)', boxShadow: '0 0 20px rgba(0,0,0,0.3)', backgroundImage: 'radial-gradient(rgba(245, 158, 11, 0.03) 1px, transparent 1px)', backgroundSize: '20px 20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                  <div style={{ fontSize: '0.7rem', fontWeight: 800, color: 'var(--text-muted)', letterSpacing: '0.15em', textTransform: 'uppercase' }}>BATTERY DEPLETION</div>
                  <div style={{ width: 40, height: 2, background: '#f59e0b', opacity: 0.5 }}></div>
                </div>
                <div style={{ flex: 1 }}>
                  <BatteryChart data={displayHistory} />
                </div>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <MetricCard
              label="ALTITUDE"
              value={units === 'metric' ? displayCurrent.altitude_m : displayCurrent.altitude_m * 3.28084}
              unit={units === 'metric' ? 'm' : 'ft'}
              icon={Navigation}
              trend={history.length > 1 ? displayCurrent.altitude_m - history[history.length - 2].altitude_m : 0}
            />
            <MetricCard
              label="SPEED"
              value={units === 'metric' ? displayCurrent.speed_kmh : displayCurrent.speed_kmh * 0.539957}
              unit={units === 'metric' ? 'km/h' : 'knots'}
              icon={Activity}
            />
            <MetricCard
              label="BATTERY"
              value={displayCurrent.battery_pct}
              unit="%"
              icon={Zap}
              color={displayCurrent.battery_pct < 20 ? 'var(--accent-red)' : 'var(--accent-blue)'}
            />
            <MetricCard
              label="BATT TEMP"
              value={displayCurrent.battery_temp_c}
              unit="°C"
              icon={Thermometer}
              color={displayCurrent.battery_temp_c > 45 ? 'var(--accent-orange)' : 'var(--text-main)'}
            />

            <div className="status-card">
              <div style={{ color: 'var(--text-muted)', fontSize: '0.7rem', fontWeight: 800, letterSpacing: '0.1em', marginBottom: '1rem' }}>MISSION PHASE</div>
              <FlightPhaseBadge phase={displayCurrent.flight_phase} />
            </div>

            <TerminalFeed packets={displayHistory} />
          </div>
        </div>
      )}
    </div>
  );
};

const MetricCard = ({ label, value, unit, icon: Icon, color, trend }) => (
  <div className="status-card" style={{ position: 'relative' }}>
    <div style={{ color: 'var(--text-muted)', fontSize: '0.65rem', fontWeight: 800, letterSpacing: '0.15em', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
      <Icon size={12} style={{ color: color || 'var(--accent-blue)' }} /> {label}
    </div>
    <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.4rem' }}>
      <span style={{ fontSize: '1.75rem', fontWeight: 700, color: color || 'var(--text-main)', letterSpacing: '-0.02em', fontFamily: 'Outfit' }}>
        {typeof value === 'number' ? value.toFixed(1) : (value || '0.0')}
      </span>
      <span style={{ fontSize: '0.8rem', color: 'var(--text-dim)', fontWeight: 600 }}>{unit}</span>
    </div>
    {trend !== undefined && trend !== 0 && (
      <div style={{
        position: 'absolute',
        top: '1.25rem',
        right: '1.25rem',
        fontSize: '0.7rem',
        color: trend > 0 ? 'var(--accent-green)' : 'var(--accent-red)',
        display: 'flex',
        alignItems: 'center',
        gap: '0.2rem',
        fontWeight: 700,
        fontFamily: 'JetBrains Mono'
      }}>
        {trend > 0 ? '▲' : '▼'}{Math.abs(trend).toFixed(1)}
      </div>
    )}
  </div>
);

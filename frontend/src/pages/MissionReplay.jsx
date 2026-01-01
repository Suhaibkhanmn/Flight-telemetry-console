import { useState, useEffect, useMemo } from 'react';
import { Play, Pause, RotateCcw, Clock, Target, Download, ChevronRight, Activity, Zap, Navigation } from 'lucide-react';
import { flightsApi } from '../api/flightsApi';
import { useReplay } from '../hooks/useReplay';
import { normalizeTelemetry } from '../contracts/telemetry';
import { MapView } from '../components/MapView';
import { BatteryChart } from '../components/BatteryChart';
import { AltitudeChart } from '../components/AltitudeChart';
import { FlightPhaseBadge } from '../components/FlightPhaseBadge';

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
  { id: 'BLR', name: 'Bengaluru Intl', lat: 13.1986, lon: 77.7066 },
  { id: 'HAL', name: 'HAL Old Airport', lat: 12.9515, lon: 77.6688 },
  { id: 'BOM', name: 'Mumbai Chhatrapati', lat: 19.0896, lon: 72.8656 },
  { id: 'DEL', name: 'Indira Gandhi Intl', lat: 28.5562, lon: 77.1000 },
];

export const MissionReplay = ({ initialTargetTimestamp = null, initialFlightId = null }) => {
  const [flights, setFlights] = useState([]);
  const [selectedFlightId, setSelectedFlightId] = useState(initialFlightId);
  const [telemetry, setTelemetry] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [followMode, setFollowMode] = useState(true);

  const {
    current,
    currentIndex,
    total,
    isPlaying,
    play,
    pause,
    seek,
    reset,
    speed,
    setSpeed,
  } = useReplay(telemetry);

  useEffect(() => {
    flightsApi.getFlights().then(setFlights).catch(err => setError(`Failed to load flights: ${err.message}`));
  }, []);

  const loadMissionData = async (flightId, targetTs = null) => {
    if (!flightId) return;
    setIsLoading(true);
    setError(null);
    setSelectedFlightId(flightId);

    try {
      const data = await flightsApi.getTelemetry(flightId);
      const normalized = data.map(normalizeTelemetry).filter(Boolean);
      console.log(`[MissionReplay] Loaded ${normalized.length} points for flight ${flightId}. First point ID:`, normalized[0]?.flight_id);
      setTelemetry(normalized);
      reset();

      if (targetTs) {
        const targetDate = new Date(targetTs).getTime();
        const targetIdx = normalized.findIndex(d => {
          const dDate = new Date(d.timestamp).getTime();
          return Math.abs(dDate - targetDate) < 2000;
        });

        if (targetIdx !== -1) {
          setTimeout(() => seek(targetIdx), 100);
        }
      }
    } catch (err) {
      setError(`Failed to load mission: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (initialFlightId) {
      loadMissionData(initialFlightId, initialTargetTimestamp);
    }
  }, [initialFlightId, initialTargetTimestamp]);

  const displayedTelemetry = useMemo(() => telemetry.slice(0, currentIndex + 1), [telemetry, currentIndex]);

  return (
    <div className="fade-in">
      <header style={{ marginBottom: '2rem', borderBottom: '1px solid var(--border)', paddingBottom: '1.5rem' }}>
        <h1 style={{ margin: 0, fontSize: '2.5rem', fontWeight: 700 }}>Mission Replay</h1>
        <p style={{ color: 'var(--text-dim)', marginTop: '0.5rem' }}>Analyze past missions with frame-by-frame precision.</p>
      </header>

      {error && <div className="error-message">{error}</div>}

      <div style={{ display: 'flex', gap: '1.5rem', marginBottom: '2rem' }}>
        <select
          onChange={(e) => loadMissionData(parseInt(e.target.value))}
          value={selectedFlightId || ''}
          style={{
            background: 'var(--bg-glass)',
            color: 'white',
            padding: '0.85rem 1.5rem',
            borderRadius: '12px',
            border: '1px solid var(--border)',
            width: '350px',
            fontSize: '0.95rem',
            fontWeight: 600
          }}
        >
          <option value="">Select a historical mission...</option>
          {flights.map(f => (
            <option key={f.id} value={f.id}>
              {f.name} (ID: {f.id}) — {new Date(f.start_time).toLocaleDateString()}
            </option>
          ))}
        </select>
      </div>

      {isLoading && (
        <div className="loading-overlay">
          <Activity className="animate-spin" size={32} color="var(--accent-blue)" />
          <span>Restoring Mission Data...</span>
        </div>
      )}

      {telemetry.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 340px', gap: '2rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div className="controls-bar" style={{ margin: 0 }}>
              <button onClick={isPlaying ? pause : play} style={{ background: 'transparent', border: 'none', color: 'white', cursor: 'pointer' }}>
                {isPlaying ? <Pause size={24} fill="white" /> : <Play size={24} fill="white" />}
              </button>
              <button onClick={reset} style={{ background: 'transparent', border: 'none', color: 'var(--text-dim)', cursor: 'pointer' }}>
                <RotateCcw size={20} />
              </button>
              <input
                type="range"
                className="replay-slider"
                min="0"
                max={total - 1}
                value={currentIndex}
                onChange={(e) => seek(parseInt(e.target.value))}
              />
              <div style={{ fontSize: '0.85rem', minWidth: '80px', fontFamily: 'JetBrains Mono', color: 'var(--accent-cyan)' }}>
                {currentIndex + 1} / {total}
              </div>
              <select
                value={speed}
                onChange={(e) => setSpeed(parseFloat(e.target.value))}
                style={{ background: 'rgba(255,255,255,0.05)', color: 'white', border: '1px solid var(--border)', padding: '0.4rem', borderRadius: '6px' }}
              >
                {[0.5, 1, 2, 5, 10].map(s => <option key={s} value={s}>{s}x Speed</option>)}
              </select>
            </div>

            <div className="map-wrapper" style={{ height: '500px', margin: 0 }}>
              <MapView
                position={current ? [current.lat, current.lon] : null}
                history={displayedTelemetry}
                fullHistory={telemetry}
                followMode={followMode}
                airports={GLOBAL_AIRPORTS}
                selectedFlightId={selectedFlightId}
              />
              <div style={{ position: 'absolute', top: '1rem', left: '1rem', zIndex: 1000 }}>
                <button
                  onClick={() => setFollowMode(!followMode)}
                  style={{ background: 'var(--bg-glass)', border: '1px solid var(--border)', color: 'white', padding: '10px 15px', borderRadius: '8px', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.75rem', fontWeight: 700, backdropFilter: 'blur(8px)' }}
                >
                  <Target size={16} color={followMode ? 'var(--accent-blue)' : 'white'} /> {followMode ? 'FOLLOW: ON' : 'FREE CAM'}
                </button>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
              <div className="status-card" style={{ height: '250px', display: 'flex', flexDirection: 'column', padding: '1.5rem', border: '1px solid rgba(59, 130, 246, 0.2)', backgroundImage: 'radial-gradient(rgba(59, 130, 246, 0.03) 1px, transparent 1px)', backgroundSize: '20px 20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                  <div style={{ fontSize: '0.7rem', fontWeight: 800, color: 'var(--text-muted)', letterSpacing: '0.15em', textTransform: 'uppercase' }}>REPLAY ALTITUDE</div>
                  <div style={{ width: 30, height: 2, background: 'var(--accent-blue)', opacity: 0.5 }}></div>
                </div>
                <div style={{ flex: 1 }}>
                  <AltitudeChart data={displayedTelemetry} />
                </div>
              </div>
              <div className="status-card" style={{ height: '250px', display: 'flex', flexDirection: 'column', padding: '1.5rem', border: '1px solid rgba(245, 158, 11, 0.2)', backgroundImage: 'radial-gradient(rgba(245, 158, 11, 0.03) 1px, transparent 1px)', backgroundSize: '20px 20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
                  <div style={{ fontSize: '0.7rem', fontWeight: 800, color: 'var(--text-muted)', letterSpacing: '0.15em', textTransform: 'uppercase' }}>REPLAY BATTERY</div>
                  <div style={{ width: 30, height: 2, background: '#f59e0b', opacity: 0.5 }}></div>
                </div>
                <div style={{ flex: 1 }}>
                  <BatteryChart data={displayedTelemetry} />
                </div>
              </div>
              </div>
            </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            <div className="status-card" style={{ background: 'linear-gradient(145deg, rgba(59, 130, 246, 0.1), transparent)' }}>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.65rem', fontWeight: 800, letterSpacing: '0.15em', marginBottom: '1rem' }}>REPLAY TIMESTAMP</div>
              <div style={{ fontSize: '1.25rem', fontWeight: 700, fontFamily: 'JetBrains Mono', color: 'var(--accent-cyan)' }}>
                {current ? new Date(current.timestamp).toLocaleTimeString() : '--:--:--'}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginTop: '0.5rem' }}>
                {current ? new Date(current.timestamp).toLocaleDateString() : 'YYYY-MM-DD'}
              </div>
            </div>

            <MetricCard label="ALTITUDE" value={current?.altitude_m} unit="m" icon={Navigation} color="var(--accent-blue)" />
            <MetricCard label="SPEED" value={current?.speed_kmh} unit="km/h" icon={Activity} color="var(--accent-cyan)" />
            <MetricCard label="BATTERY" value={current?.battery_pct} unit="%" icon={Zap} color={current?.battery_pct < 20 ? 'var(--accent-red)' : 'var(--accent-blue)'} />

            <div className="status-card">
              <div style={{ color: 'var(--text-muted)', fontSize: '0.7rem', fontWeight: 800, letterSpacing: '0.1em', marginBottom: '1rem' }}>FLIGHT PHASE</div>
              <FlightPhaseBadge phase={current?.flight_phase} />
            </div>
          </div>
        </div>
      )}

      {selectedFlightId && telemetry.length === 0 && !isLoading && (
        <div style={{ textAlign: 'center', padding: '10rem 2rem', color: 'var(--text-dim)', border: '1px dashed var(--border)', borderRadius: '20px' }}>
          <Activity size={48} style={{ opacity: 0.1, marginBottom: '1.5rem' }} />
          <h3>Mission Log Not Found</h3>
          <p>The telemetry data for this mission could not be retrieved from the blackbox.</p>
        </div>
      )}
    </div>
  );
};

const MetricCard = ({ label, value, unit, icon: Icon, color }) => (
  <div className="status-card">
    <div style={{ color: 'var(--text-muted)', fontSize: '0.6rem', fontWeight: 800, letterSpacing: '0.15em', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
      <Icon size={12} style={{ color }} /> {label}
    </div>
    <div style={{ display: 'flex', alignItems: 'baseline', gap: '0.4rem' }}>
      <span style={{ fontSize: '1.5rem', fontWeight: 700, color: 'white' }}>
        {typeof value === 'number' ? value.toFixed(1) : '--.-'}
      </span>
      <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)', fontWeight: 600 }}>{unit}</span>
    </div>
  </div>
);

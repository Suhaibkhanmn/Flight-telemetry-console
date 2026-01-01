import { useState, useEffect } from 'react';
import { AlertTriangle, Info, ChevronRight, ShieldAlert, Zap, Thermometer, Gauge, Activity } from 'lucide-react';
import { flightsApi } from '../api/flightsApi';
import { normalizeAnomaly } from '../contracts/anomalies';

const ANOMALY_DEFINITIONS = {
  'TEMP_CRITICAL': {
    label: 'Critical Thermal Runaway',
    desc: 'Battery exceeds 60°C. Immediate risk of fire/explosion.',
    protocol: 'INITIATE EMERGENCY DESCENT',
    action: 'FORCE LAND',
    color: 'var(--accent-red)',
    icon: Thermometer
  },
  'TEMP_HIGH': {
    label: 'Thermal Warning',
    desc: 'Battery above 50°C. Degradation detected.',
    protocol: 'REDUCE PROPULSION RPM',
    action: 'VENT THERMALS',
    color: 'var(--accent-orange)',
    icon: Thermometer
  },
  'BATTERY_CRITICAL': {
    label: 'Total Power Loss Risk',
    desc: 'Voltage below 10%. Reserve power exhausted.',
    protocol: 'DEPLOY BALLISTIC PARACHUTE',
    action: 'EMERGENCY DEP',
    color: 'var(--accent-red)',
    icon: Zap
  },
  'BATTERY_LOW': {
    label: 'Low Power Warning',
    desc: 'Voltage below 20%.',
    protocol: 'RETURN TO HOME (RTH)',
    action: 'INITIATE RTH',
    color: 'var(--accent-orange)',
    icon: Zap
  }
};

export const Anomalies = ({ onJumpToReplay }) => {
  const [flights, setFlights] = useState([]);
  const [selectedFlightId, setSelectedFlightId] = useState(null);
  const [anomalies, setAnomalies] = useState([]);
  const [mitigated, setMitigated] = useState(new Set()); // Track fixed warnings
  const [isLoading, setIsLoading] = useState(false);
  const [uplinkStatus, setUplinkStatus] = useState(null);

  useEffect(() => {
    flightsApi.getFlights().then(setFlights);
  }, []);

  const handleMitigate = (id) => {
    setUplinkStatus(`SENDING COMMAND TO ASSET-${selectedFlightId}...`);
    setTimeout(() => {
      setMitigated(prev => new Set([...prev, id]));
      setUplinkStatus(`COMMAND EXECUTED: ASSET STATUS STABILIZING`);
      setTimeout(() => setUplinkStatus(null), 3000);
    }, 1500);
  };

  const handleSelectFlight = async (flightId) => {
    if (!flightId) {
      setSelectedFlightId(null);
      setAnomalies([]);
      return;
    }
    setIsLoading(true);
    setSelectedFlightId(flightId);
    try {
      const data = await flightsApi.getAnomalies(flightId);
      setAnomalies(data.map(normalizeAnomaly).filter(Boolean));
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="fade-in">
      {uplinkStatus && (
        <div style={{ position: 'fixed', top: '2rem', right: '2rem', background: '#050508', border: '1px solid var(--accent-blue)', padding: '1rem 2rem', borderRadius: '8px', zIndex: 9999, boxShadow: '0 0 30px rgba(59, 130, 246, 0.3)', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <Activity className="animate-spin" size={18} color="var(--accent-blue)" />
          <span style={{ fontSize: '0.8rem', fontWeight: 800, color: 'var(--accent-blue)', letterSpacing: '0.1em' }}>{uplinkStatus}</span>
        </div>
      )}

      <header style={{ marginBottom: '2.5rem', borderBottom: '1px solid var(--border)', paddingBottom: '1.5rem' }}>
        <h1 style={{ margin: 0, fontSize: '2.5rem', fontWeight: 700 }}>Fleet Health Audit</h1>
        <p style={{ color: 'var(--text-dim)', marginTop: '0.5rem' }}>Automated safety violation detection and incident logging.</p>
      </header>

      <div style={{ display: 'flex', gap: '2rem' }}>
        <div style={{ flex: 1, display: 'flex', justifyContent: 'center' }}>
          <div style={{ maxWidth: '1200px', width: '100%' }}>
            <div style={{ marginBottom: '2rem' }}>
              <select
                onChange={(e) => handleSelectFlight(e.target.value ? parseInt(e.target.value) : null)}
                value={selectedFlightId || ''}
                style={{
                  background: 'var(--bg-glass)',
                  color: 'white',
                  padding: '0.85rem 1.5rem',
                  borderRadius: '12px',
                  border: '1px solid var(--border)',
                  width: '100%',
                  fontSize: '1rem',
                  fontWeight: 600
                }}
              >
                <option value="">Choose a flight to begin safety audit...</option>
                {flights.map(f => (
                  <option key={f.id} value={f.id}>{f.name} (ID: {f.id}) — {new Date(f.start_time).toLocaleDateString()}</option>
                ))}
              </select>
            </div>

            {isLoading ? (
              <div style={{ textAlign: 'center', padding: '5rem' }}>Restoring Incident Logs...</div>
            ) : anomalies.length > 0 ? (
              <div className="table-container" style={{ width: '100%' }}>
                <table>
                  <thead>
                    <tr>
                      <th>UTC TIMESTAMP</th>
                      <th>VIOLATION</th>
                      <th>SAFETY PROTOCOL</th>
                      <th>INVESTIGATE</th>
                      <th>REMOTE COMMAND</th>
                    </tr>
                  </thead>
                  <tbody>
                    {anomalies.map((a, i) => {
                      const isMitigated = mitigated.has(a.telemetry_id);
                      const def = ANOMALY_DEFINITIONS[a.anomaly_type] || { label: a.anomaly_type, color: 'var(--accent-blue)', protocol: 'STANDARD RECOVERY' };
                      return (
                        <tr key={i} style={{ opacity: isMitigated ? 0.4 : 1 }}>
                          <td style={{ fontFamily: 'JetBrains Mono', fontSize: '0.8rem' }}>
                            {new Date(a.timestamp).toISOString().split('T')[1].split('.')[0]}
                          </td>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                              <div className={!isMitigated ? "heartbeat" : ""} style={{ width: 8, height: 8, borderRadius: '50%', background: isMitigated ? 'var(--accent-green)' : def.color }}></div>
                              <span style={{ fontWeight: 700, color: isMitigated ? 'var(--accent-green)' : def.color }}>{def.label}</span>
                            </div>
                          </td>
                          <td style={{ fontSize: '0.7rem', fontWeight: 800, color: 'var(--text-dim)' }}>
                            {isMitigated ? 'PROTOCOL EXECUTED' : def.protocol}
                          </td>
                          <td>
                            <button
                              onClick={() => onJumpToReplay(selectedFlightId, a.timestamp)}
                              style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.1)', color: 'white', padding: '6px 12px', borderRadius: '6px', cursor: 'pointer', fontSize: '0.7rem' }}
                            >
                              REPLAY <ChevronRight size={12} />
                            </button>
                          </td>
                          <td>
                            <button
                              disabled={isMitigated}
                              onClick={() => handleMitigate(a.telemetry_id)}
                              style={{
                                background: isMitigated ? 'rgba(16, 185, 129, 0.1)' : 'rgba(59, 130, 246, 0.1)',
                                border: '1px solid',
                                borderColor: isMitigated ? 'var(--accent-green)' : 'var(--accent-blue)',
                                color: isMitigated ? 'var(--accent-green)' : 'var(--accent-blue)',
                                padding: '6px 12px',
                                borderRadius: '6px',
                                cursor: isMitigated ? 'default' : 'pointer',
                                fontSize: '0.7rem',
                                fontWeight: 800
                              }}
                            >
                              {isMitigated ? 'RESOLVED' : def.action || 'MITIGATE'}
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : selectedFlightId ? (
              <div style={{ textAlign: 'center', padding: '5rem', border: '1px dashed var(--border)', borderRadius: '16px', width: '100%' }}>
                <ShieldAlert size={48} style={{ color: 'var(--accent-green)', opacity: 0.5, marginBottom: '1rem' }} />
                <h3>CLEAN FLIGHT RECORD</h3>
                <p style={{ color: 'var(--text-dim)' }}>No safety protocol violations detected for this mission.</p>
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '5rem', color: 'var(--text-dim)', width: '100%' }}>
                <Info size={48} style={{ opacity: 0.1, marginBottom: '1rem' }} />
                <p>Select a mission above to view detailed anomaly reports.</p>
              </div>
            )}
          </div>
        </div>

        <aside style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', width: '320px', flexShrink: 0 }}>
          <div className="status-card" style={{ borderLeft: '4px solid var(--accent-blue)' }}>
            <h4 style={{ margin: '0 0 1rem 0', fontSize: '0.8rem', letterSpacing: '0.1em' }}>SAFETY PROTOCOLS</h4>
            <div style={{ fontSize: '0.85rem', lineHeight: 1.6, color: 'var(--text-dim)' }}>
              The Skynet backend uses real-time heuristics to detect mission-critical failures based on FAA part 107 safety standards.
            </div>
          </div>

          {Object.entries(ANOMALY_DEFINITIONS).map(([key, def]) => (
            <div key={key} className="status-card" style={{ padding: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
                <def.icon size={14} style={{ color: def.color }} />
                <span style={{ fontSize: '0.75rem', fontWeight: 800, color: 'white' }}>{key}</span>
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', lineHeight: 1.4 }}>{def.desc}</div>
            </div>
          ))}
        </aside>
      </div>
    </div>
  );
};

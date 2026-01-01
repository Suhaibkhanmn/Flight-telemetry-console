import { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { Activity, History, AlertTriangle } from 'lucide-react';
import { Landing } from './pages/Landing';
import { NotFound } from './pages/NotFound';
import { LiveMission } from './pages/LiveMission';
import { MissionReplay } from './pages/MissionReplay';
import { Anomalies } from './pages/Anomalies';

function ConsoleLayout({ children }) {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <div className="console-layout">
      <aside className="sidebar">
        <div className="sidebar-header" style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '3rem' }}>
          <div
            style={{
              background: 'linear-gradient(135deg, var(--accent-blue), var(--accent-purple))',
              padding: '10px',
              borderRadius: '10px',
              boxShadow: '0 0 20px rgba(59, 130, 246, 0.4)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            <Activity size={24} color="white" strokeWidth={3} />
          </div>
          <div>
            <div style={{ fontWeight: '800', letterSpacing: '0.08em', fontSize: '1.2rem', color: 'white' }}>SKYNET</div>
            <div style={{ fontSize: '0.6rem', color: 'var(--accent-cyan)', letterSpacing: '0.2em', fontWeight: 700 }}>FLIGHT OPS V1.0</div>
          </div>
        </div>

        <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          <button
            className={`nav-btn ${location.pathname === '/live' ? 'active' : ''}`}
            onClick={() => navigate('/live')}
          >
            <Activity size={18} strokeWidth={2.5} /> Live Mission
          </button>
          <button
            className={`nav-btn ${location.pathname === '/replay' ? 'active' : ''}`}
            onClick={() => navigate('/replay')}
          >
            <History size={18} strokeWidth={2.5} /> Mission Replay
          </button>
          <button
            className={`nav-btn ${location.pathname === '/anomalies' ? 'active' : ''}`}
            onClick={() => navigate('/anomalies')}
          >
            <AlertTriangle size={18} strokeWidth={2.5} /> Anomalies
          </button>
        </nav>

        <div
          style={{
            marginTop: 'auto',
            padding: '1.5rem',
            background: 'linear-gradient(145deg, rgba(0,0,0,0.4), rgba(255,255,255,0.02))',
            borderRadius: '16px',
            border: '1px solid var(--border)',
          }}
        >
          <div style={{ color: 'var(--text-dim)', marginBottom: '0.75rem', fontSize: '0.65rem', letterSpacing: '0.1em', fontWeight: 800 }}>
            COMMAND CENTER
          </div>
          <div className="connection-status" style={{ fontSize: '0.7rem', fontWeight: 700 }}>
            <div className="heartbeat" style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--accent-green)', boxShadow: '0 0 10px var(--accent-green)', marginRight: '0.5rem' }}></div>
            <span style={{ color: 'var(--accent-green)' }}>ENCRYPTED LINK ACTIVE</span>
          </div>
        </div>
      </aside>

      <main className="main-content">
        {children}
      </main>
    </div>
  );
}

function AppRoutes() {
  const location = useLocation();
  const navigate = useNavigate();
  const [replayState, setReplayState] = useState({ flightId: null, timestamp: null });

  const handleJumpToReplay = (flightId, timestamp) => {
    setReplayState({ flightId, timestamp });
    navigate('/replay');
  };

  const isConsolePage = ['/live', '/replay', '/anomalies'].includes(location.pathname);

  if (isConsolePage) {
    return (
      <ConsoleLayout onJumpToReplay={handleJumpToReplay}>
        <Routes>
          <Route path="/live" element={<LiveMission />} />
          <Route
            path="/replay"
            element={
              <MissionReplay
                initialTargetTimestamp={replayState.timestamp}
                initialFlightId={replayState.flightId}
              />
            }
          />
          <Route
            path="/anomalies"
            element={<Anomalies onJumpToReplay={handleJumpToReplay} />}
          />
        </Routes>
      </ConsoleLayout>
    );
  }

  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}

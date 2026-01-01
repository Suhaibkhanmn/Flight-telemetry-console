import { Activity, ArrowRight, Zap, Globe, Shield, Terminal as TerminalIcon, Satellite, Cpu } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const Landing = () => {
  const navigate = useNavigate();

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      minHeight: '100vh',
      background: '#050508',
      backgroundImage: `
        radial-gradient(circle at 50% -20%, rgba(59, 130, 246, 0.2), transparent 50%),
        radial-gradient(circle at 0% 100%, rgba(139, 92, 246, 0.1), transparent 40%)
      `,
      color: 'var(--text-main)',
      padding: '2rem',
      position: 'relative',
      overflow: 'hidden'
    }}>
      <div style={{
        position: 'absolute',
        top: 0, left: 0, right: 0, height: '2px',
        background: 'rgba(59, 130, 246, 0.1)',
        boxShadow: '0 0 20px rgba(59, 130, 246, 0.5)',
        zIndex: 10,
        animation: 'scanline 8s linear infinite'
      }}></div>

      <div style={{
        position: 'absolute',
        top: 0, left: 0, right: 0, bottom: 0,
        backgroundImage: 'linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px)',
        backgroundSize: '40px 40px',
        maskImage: 'radial-gradient(ellipse at center, black, transparent 80%)',
        pointerEvents: 'none',
      }}></div>

      <div style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        zIndex: 1,
        textAlign: 'center'
      }}>
        <div style={{
          background: 'rgba(59, 130, 246, 0.1)',
          padding: '0.75rem 1.5rem',
          borderRadius: '30px',
          border: '1px solid rgba(59, 130, 246, 0.3)',
          marginBottom: '2rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem'
        }}>
          <div className="heartbeat" style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--accent-cyan)' }}></div>
          <span style={{ fontSize: '0.75rem', fontWeight: 800, letterSpacing: '0.2em', color: 'var(--accent-cyan)' }}>VIRTUAL SATELLITE LINK ACTIVE</span>
        </div>

        <h1 style={{
          fontSize: '5rem',
          fontWeight: '900',
          marginBottom: '1rem',
          letterSpacing: '-0.05em',
          lineHeight: 1,
          background: 'linear-gradient(to bottom, #fff 40%, #64748b)',
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
        }}>
          SKYNET<br />CONSOLE
        </h1>

        <p style={{
          fontSize: '1.25rem',
          color: 'var(--text-dim)',
          marginBottom: '4rem',
          maxWidth: '550px',
          lineHeight: 1.6,
          fontWeight: 400
        }}>
          The industry-standard telemetry platform for real-time mission monitoring, automated anomaly detection, and deep-flight analysis.
        </p>

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: '3rem',
          marginBottom: '5rem'
        }}>
          <HeroFeature icon={Satellite} title="Telemetry" desc="Live 10Hz data link" />
          <HeroFeature icon={Shield} title="Analysis" desc="Automated heuristics" />
          <HeroFeature icon={TerminalIcon} title="Logs" desc="Blackbox persistence" />
        </div>

        <button
          onClick={() => navigate('/live')}
          style={{
            background: 'white',
            color: 'black',
            border: 'none',
            padding: '1.25rem 3rem',
            borderRadius: '50px',
            fontSize: '1.1rem',
            fontWeight: '800',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '1rem',
            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
            boxShadow: '0 0 30px rgba(255, 255, 255, 0.2)',
          }}
          onMouseEnter={(e) => {
            e.target.style.transform = 'scale(1.05)';
            e.target.style.boxShadow = '0 0 50px rgba(59, 130, 246, 0.4)';
          }}
          onMouseLeave={(e) => {
            e.target.style.transform = 'scale(1)';
            e.target.style.boxShadow = '0 0 30px rgba(255, 255, 255, 0.2)';
          }}
        >
          ENTER THE PORTAL
          <ArrowRight size={22} strokeWidth={3} />
        </button>
      </div>
    </div>
  );
};

const HeroFeature = ({ icon: Icon, title, desc }) => (
  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.75rem' }}>
    <div style={{ color: 'var(--accent-blue)', background: 'rgba(59, 130, 246, 0.1)', padding: '12px', borderRadius: '12px', border: '1px solid rgba(59, 130, 246, 0.2)' }}>
      <Icon size={24} />
    </div>
    <div>
      <div style={{ fontWeight: 800, fontSize: '0.9rem', letterSpacing: '0.05em' }}>{title.toUpperCase()}</div>
      <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginTop: '0.25rem' }}>{desc}</div>
    </div>
  </div>
);

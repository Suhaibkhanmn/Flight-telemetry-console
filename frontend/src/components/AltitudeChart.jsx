import { useMemo } from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export const AltitudeChart = ({ data }) => {
  const chartData = useMemo(() => {
    if (!data || data.length === 0) return [];
    return data.map((d, idx) => ({
      time: idx,
      value: typeof d.altitude_m === 'number' ? d.altitude_m : parseFloat(d.altitude_m) || 0,
      timestamp: d.timestamp,
    }));
  }, [data]);

  const latestValue = useMemo(() => {
    if (chartData.length === 0) return 0;
    return chartData[chartData.length - 1]?.value ?? 0;
  }, [chartData]);

  if (chartData.length === 0) {
    return (
      <div className="chart-container">
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>Altitude</span>
          <span style={{ fontWeight: '600' }}>No data</span>
        </div>
      </div>
    );
  }

  return (
    <div style={{ width: '100%', height: '100%', minHeight: '200px', position: 'relative' }}>
      <div style={{ position: 'absolute', top: 0, right: 0, textAlign: 'right', zIndex: 10 }}>
        <div style={{ fontSize: '1.25rem', fontWeight: 700, color: 'white', fontFamily: 'JetBrains Mono' }}>
          {Math.round(latestValue)}<span style={{ fontSize: '0.7rem', color: 'var(--text-dim)', marginLeft: '4px' }}>m</span>
        </div>
      </div>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="altitudeGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4} />
              <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(59, 130, 246, 0.1)" vertical={false} />
          <XAxis hide />
          <YAxis domain={['auto', 'auto']} fontSize={10} stroke="rgba(255,255,255,0.2)" tickLine={false} axisLine={false} />
          <Tooltip
            cursor={{ stroke: 'rgba(59, 130, 246, 0.5)', strokeWidth: 1 }}
            content={({ active, payload }) => {
              if (active && payload && payload.length) {
                return (
                  <div style={{ background: 'rgba(5, 5, 8, 0.9)', border: '1px solid var(--accent-blue)', padding: '8px 12px', borderRadius: '4px', backdropFilter: 'blur(10px)', boxShadow: '0 0 20px rgba(0,0,0,0.5)' }}>
                    <div style={{ fontSize: '0.6rem', color: 'var(--text-dim)', marginBottom: '4px', letterSpacing: '0.1em' }}>DATA_POINT</div>
                    <div style={{ fontSize: '0.9rem', fontWeight: 800, color: 'white', fontFamily: 'JetBrains Mono' }}>
                      {Math.round(payload[0].value)} <span style={{ fontSize: '0.7rem', color: 'var(--accent-blue)' }}>M</span>
                    </div>
                  </div>
                );
              }
              return null;
            }}
          />
          <Area
            type="monotone"
            dataKey="value"
            stroke="#3b82f6"
            strokeWidth={2}
            fillOpacity={1}
            fill="url(#altitudeGradient)"
            isAnimationActive={false}
            dot={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

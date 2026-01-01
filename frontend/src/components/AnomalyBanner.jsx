import { AlertTriangle } from 'lucide-react';

export const AnomalyBanner = ({ anomalies = [] }) => {
  if (!anomalies || anomalies.length === 0) {
    return null;
  }

  const latestAnomaly = anomalies[anomalies.length - 1];

  return (
    <div className="anomaly-banner">
      <AlertTriangle size={20} strokeWidth={2.5} />
      <span>
        {anomalies.length} active anomaly{anomalies.length > 1 ? 's' : ''} detected.
        Latest: {latestAnomaly.anomaly_type} at {new Date(latestAnomaly.timestamp).toLocaleTimeString()}
      </span>
    </div>
  );
};

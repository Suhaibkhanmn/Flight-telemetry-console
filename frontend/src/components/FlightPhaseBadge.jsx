export const FlightPhaseBadge = ({ phase }) => {
  const phaseMap = {
    'GROUND': { label: 'GROUND', className: 'badge' },
    'TAKEOFF': { label: 'TAKEOFF', className: 'badge badge-primary' },
    'CLIMB': { label: 'CLIMB', className: 'badge badge-primary' },
    'CRUISE': { label: 'CRUISE', className: 'badge badge-primary' },
    'DESCENT': { label: 'DESCENT', className: 'badge badge-warning' },
    'LANDING': { label: 'LANDING', className: 'badge badge-warning' },
  };

  const config = phaseMap[phase] || { label: phase || 'UNKNOWN', className: 'badge' };

  return <span className={config.className}>{config.label}</span>;
};

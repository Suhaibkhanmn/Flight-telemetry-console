import React, { useEffect, useRef, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, CircleMarker, useMap, Tooltip, Popup } from 'react-leaflet';
import L from 'leaflet';
import { PlaneTakeoff, Activity } from 'lucide-react';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

function MapUpdater({ position, followMode }) {
  const map = useMap();

  useEffect(() => {
    if (followMode && position && position[0] && position[1]) {
      map.setView(position, map.getZoom(), { animate: true, duration: 1.0 });
    }
  }, [position, followMode, map]);

  return null;
}

export const MapView = ({
  position,
  history = [],
  fullHistory = [], // NEW: The entire mission path for replay ghosting
  followMode = true,
  fleet = {},
  airports = [],
  selectedFlightId = null,
  onSelectFlight = () => { },
  currentFlightPhase = null, // For landing airport detection
  activeFlights = [], // Flight manifest data
  onFlightInfoClose = () => { } // Callback to close flight info panel
}) => {
  const mapRef = useRef(null);

  const pathPositions = useMemo(() => {
    return history
      .filter(p => !selectedFlightId || p.flight_id === selectedFlightId)
      .map(p => {
        const lat = p?.lat !== undefined ? p.lat : p?.[0];
        const lon = p?.lon !== undefined ? p.lon : p?.[1];
        if (typeof lat !== 'number' || typeof lon !== 'number') return null;
        if (lat === 0 && lon === 0) return null;
        return [lat, lon];
      })
      .filter(p => p !== null);
  }, [history, selectedFlightId]);

  const fullPathPositions = useMemo(() => {
    const src = fullHistory.length > 0 ? fullHistory : history;
    return src
      .filter(p => !selectedFlightId || p.flight_id === selectedFlightId)
      .map(p => {
        const lat = p?.lat !== undefined ? p.lat : p?.[0];
        const lon = p?.lon !== undefined ? p.lon : p?.[1];
        if (typeof lat !== 'number' || typeof lon !== 'number') return null;
        return [lat, lon];
      })
      .filter(p => p !== null);
  }, [fullHistory, history, selectedFlightId]);

  const createAircraftIcon = (rotation, isSelected) => L.divIcon({
    className: 'aircraft-icon-container',
    html: `
      <div style="position: relative; width: ${isSelected ? '48px' : '32px'}; height: ${isSelected ? '48px' : '32px'}; display: flex; align-items: center; justify-content: center;">
        ${isSelected ? '<div class="radar-ping"></div>' : ''}
        <div style="transform: rotate(${rotation}deg); transition: transform 0.4s ease-out; position: relative; z-index: 2;">
          <svg viewBox="0 0 24 24" width="${isSelected ? '36' : '24'}" height="${isSelected ? '36' : '24'}" style="filter: drop-shadow(0 0 5px rgba(59, 130, 246, 0.8));">
            <path d="M12 2L4.5 20.29L5.21 21L12 18L18.79 21L19.5 20.29L12 2Z" fill="${isSelected ? '#3b82f6' : '#94a3b8'}" stroke="white" stroke-width="1" />
          </svg>
        </div>
      </div>
    `,
    iconSize: [48, 48],
    iconAnchor: [24, 24]
  });

  const airportIcon = useMemo(() => L.divIcon({
    className: 'airport-icon-container',
    html: `
      <div style="position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center;">
        <div style="background: #06b6d4; width: 10px; height: 10px; border-radius: 50%; box-shadow: 0 0 15px rgba(6, 182, 212, 0.9), 0 0 30px rgba(6, 182, 212, 0.5); position: relative; z-index: 2;"></div>
        <div style="position: absolute; width: 30px; height: 30px; border: 1px solid #06b6d4; border-radius: 50%; animation: radar-pulse 2s infinite; opacity: 0.5; pointer-events: none; z-index: 1;"></div>
      </div>
    `,
    iconSize: [30, 30],
    iconAnchor: [15, 15]
  }), []);

  const departureAirport = useMemo(() => {
    if (pathPositions.length === 0 || airports.length === 0) return null;
    const start = pathPositions[0];

    let closest = null;
    let minDict = 1.0;

    for (const airport of airports) {
      const dist = Math.sqrt(Math.pow(airport.lat - start[0], 2) + Math.pow(airport.lon - start[1], 2));
      if (dist < minDict) {
        minDict = dist;
        closest = airport;
      }
    }
    return closest;
  }, [pathPositions, airports]);

  const landingAirport = useMemo(() => {
    if (!position || !currentFlightPhase ||
      (currentFlightPhase !== 'DESCENT' && currentFlightPhase !== 'LANDING') ||
      airports.length === 0) {
      return null;
    }

    let closest = null;
    let minDict = 1.0;

    for (const airport of airports) {
      const dist = Math.sqrt(Math.pow(airport.lat - position[0], 2) + Math.pow(airport.lon - position[1], 2));
      if (dist < minDict) {
        minDict = dist;
        closest = airport;
      }
    }
    return closest;
  }, [position, currentFlightPhase, airports]);

  const adjustedPath = useMemo(() => {
    if (pathPositions.length === 0) return [];

    if (!departureAirport) return pathPositions;
    const newPath = [...pathPositions];
    newPath[0] = [departureAirport.lat, departureAirport.lon];
    return newPath;
  }, [pathPositions, departureAirport]);

  const getRotation = (path) => {
    if (!path || path.length < 2) return 0;
    const p1 = path[path.length - 2];
    const p2 = path[path.length - 1];
    const toRad = (d) => (d * Math.PI) / 180;
    const lat1 = toRad(p1.lat || p1[0]);
    const lat2 = toRad(p2.lat || p2[0]);
    const lon1 = toRad(p1.lon || p1[1]);
    const lon2 = toRad(p2.lon || p2[1]);
    const y = Math.sin(lon2 - lon1) * Math.cos(lat2);
    const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(lon2 - lon1);
    return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  };

  const findClosestAirport = (lat, lon, airports) => {
    if (!airports || airports.length === 0) return null;
    let closest = null;
    let minDist = 1.0; // Approx 100km in lat/lon space

    for (const airport of airports) {
      const dist = Math.sqrt(Math.pow(airport.lat - lat, 2) + Math.pow(airport.lon - lon, 2));
      if (dist < minDist) {
        minDist = dist;
        closest = airport;
      }
    }
    return closest;
  };

  const predictDestination = (history, current, airports) => {
    if (!history || history.length < 2 || !airports || airports.length === 0 || !current) return null;

    const recentPoints = history.slice(-5);
    if (recentPoints.length < 2) return null;

    const lastPoint = current;
    const prevPoint = recentPoints[recentPoints.length - 2];

    const toRad = (d) => (d * Math.PI) / 180;
    const lat1 = toRad(prevPoint.lat);
    const lat2 = toRad(lastPoint.lat);
    const lon1 = toRad(prevPoint.lon);
    const lon2 = toRad(lastPoint.lon);
    const y = Math.sin(lon2 - lon1) * Math.cos(lat2);
    const x = Math.cos(lat1) * Math.sin(lat2) - Math.sin(lat1) * Math.cos(lat2) * Math.cos(lon2 - lon1);
    const bearing = (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;

    const distanceKm = 50;
    const R = 6371;
    const dLat = (distanceKm / R) * Math.cos(toRad(bearing));
    const dLon = (distanceKm / R) * Math.sin(toRad(bearing)) / Math.cos(toRad(lastPoint.lat));
    const projectedLat = lastPoint.lat + (dLat * 180 / Math.PI);
    const projectedLon = lastPoint.lon + (dLon * 180 / Math.PI);

    return findClosestAirport(projectedLat, projectedLon, airports);
  };

  return (
    <div className="map-wrapper" style={{ height: '100%', width: '100%' }}>
      <MapContainer
        center={position || [20, 0]}
        zoom={position ? 12 : 3}
        style={{ height: '100%', width: '100%' }}
        zoomControl={false}
        attributionControl={false}
        ref={mapRef}
      >
        <TileLayer url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png" />
        <MapUpdater position={position} followMode={followMode} />

        {airports && Array.isArray(airports) && airports.length > 0 && airports.map(airport => {
          if (!airport || typeof airport.lat !== 'number' || typeof airport.lon !== 'number') {
            return null;
          }
          return (
            <Marker
              key={`airport-${airport.id || airport.lat}-${airport.lon}`}
              position={[airport.lat, airport.lon]}
              icon={airportIcon}
              zIndexOffset={100}
            >
              <Tooltip direction="top" offset={[0, -10]} opacity={1} permanent={false}>
                <span className="waypoint-label" style={{ fontSize: '0.75rem', fontWeight: 700, color: '#06b6d4' }}>
                  {airport.id || 'AIRPORT'} - {airport.name || 'Unknown'}
                </span>
              </Tooltip>
            </Marker>
          );
        })}

        {Object.entries(fleet).map(([id, data]) => {
          const fid = Number(id);
          if (fid === selectedFlightId) return null;

          const rotation = getRotation(data.history);
          const pos = [data.current.lat, data.current.lon];

          const flightHistory = data.history || [];
          const departurePoint = flightHistory.length > 0 ? flightHistory[0] : null;
          const destinationPoint = data.current;
          const depAirport = departurePoint ? findClosestAirport(departurePoint.lat, departurePoint.lon, airports) : null;
          const destAirport = predictDestination(flightHistory, destinationPoint, airports) || findClosestAirport(destinationPoint.lat, destinationPoint.lon, airports);
          const currentPhase = data.current?.flight_phase || 'UNKNOWN';

          return (
            <React.Fragment key={`fleet-${id}`}>
              <Polyline
                positions={data.history.map(p => [p.lat, p.lon])}
                pathOptions={{
                  color: 'rgba(148, 163, 184, 0.2)', // Even more dimmed
                  weight: 1,
                  dashArray: '4, 4',
                  interactive: false
                }}
              />
              <Marker
                position={pos}
                icon={createAircraftIcon(rotation, false)}
                eventHandlers={{
                  click: () => {
                    onSelectFlight(fid);
                  }
                }}
              >
                <Tooltip direction="right" offset={[10, 0]} opacity={0.8}>
                  <span style={{ fontSize: '10px', fontWeight: 700, color: 'var(--text-dim)' }}>ASSET-{fid}</span>
                </Tooltip>
                <Popup>
                  <div style={{
                    background: '#050508',
                    color: 'white',
                    padding: '12px',
                    borderRadius: '8px',
                    minWidth: '200px',
                    border: '1px solid rgba(59, 130, 246, 0.3)'
                  }}>
                    <div style={{
                      fontSize: '0.9rem',
                      fontWeight: 800,
                      marginBottom: '12px',
                      color: '#3b82f6',
                      letterSpacing: '0.05em'
                    }}>
                      ASSET-{fid}
                    </div>

                    <div style={{ marginBottom: '10px', fontSize: '0.75rem' }}>
                      <div style={{ color: 'rgba(255,255,255,0.5)', marginBottom: '4px', fontSize: '0.65rem' }}>FROM</div>
                      <div style={{ fontWeight: 700, color: '#3b82f6' }}>
                        {depAirport ? `${depAirport.id} - ${depAirport.name}` : 'Unknown'}
                      </div>
                    </div>

                    <div style={{ marginBottom: '10px', fontSize: '0.75rem' }}>
                      <div style={{ color: 'rgba(255,255,255,0.5)', marginBottom: '4px', fontSize: '0.65rem' }}>TO</div>
                      <div style={{ fontWeight: 700, color: destAirport ? (currentPhase === 'DESCENT' || currentPhase === 'LANDING' ? '#10b981' : '#f59e0b') : '#94a3b8' }}>
                        {destAirport ? `${destAirport.id} - ${destAirport.name}` : 'Route Unknown'}
                      </div>
                    </div>

                    <div style={{
                      marginTop: '8px',
                      paddingTop: '8px',
                      borderTop: '1px solid rgba(255,255,255,0.1)',
                      fontSize: '0.7rem',
                      color: 'rgba(255,255,255,0.6)'
                    }}>
                      Status: <span style={{ color: '#10b981', fontWeight: 600 }}>{currentPhase}</span>
                    </div>

                    <button
                      onClick={() => onSelectFlight(fid)}
                      style={{
                        marginTop: '10px',
                        width: '100%',
                        padding: '6px 12px',
                        background: 'rgba(59, 130, 246, 0.2)',
                        border: '1px solid #3b82f6',
                        borderRadius: '6px',
                        color: '#3b82f6',
                        fontWeight: 700,
                        fontSize: '0.7rem',
                        cursor: 'pointer',
                        transition: 'all 0.2s'
                      }}
                      onMouseEnter={(e) => {
                        e.target.style.background = 'rgba(59, 130, 246, 0.4)';
                      }}
                      onMouseLeave={(e) => {
                        e.target.style.background = 'rgba(59, 130, 246, 0.2)';
                      }}
                    >
                      TRACK FLIGHT
                    </button>
                  </div>
                </Popup>
              </Marker>
            </React.Fragment>
          );
        })}

        {fullPathPositions.length > 1 && (
          <Polyline
            positions={fullPathPositions}
            pathOptions={{
              color: 'rgba(255, 255, 255, 0.25)',
              weight: 3,
              dashArray: '8, 8',
              interactive: false
            }}
          />
        )}

        {adjustedPath.length > 1 && (
          <Polyline
            key={`hero-path-${selectedFlightId}`}
            positions={adjustedPath}
            fill={false}
            stroke={true}
            pathOptions={{
              color: '#3b82f6',
              weight: 6,
              opacity: 1,
              lineCap: 'round',
              lineJoin: 'round',
              className: 'flight-path-line',
              dashArray: '15, 15'
            }}
          />
        )}

        {departureAirport && (
          <Marker position={[departureAirport.lat, departureAirport.lon]} icon={L.divIcon({
            className: 'origin-plane',
            html: `
              <div style="position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center;">
                <div style="background: #3b82f6; width: 12px; height: 12px; border-radius: 50%; box-shadow: 0 0 20px rgba(59, 130, 246, 0.9), 0 0 40px rgba(59, 130, 246, 0.5); position: relative; z-index: 2;"></div>
                <div style="position: absolute; width: 35px; height: 35px; border: 2px solid #3b82f6; border-radius: 50%; animation: radar-pulse 2s infinite; opacity: 0.6; pointer-events: none; z-index: 1;"></div>
              </div>
            `,
            iconSize: [35, 35],
            iconAnchor: [17.5, 17.5]
          })}>
            <Tooltip direction="top" offset={[0, -10]} opacity={1} permanent={false}>
              <span className="waypoint-label" style={{ fontSize: '0.75rem', fontWeight: 700, color: '#3b82f6' }}>
                DEPARTURE: {departureAirport.id} - {departureAirport.name}
              </span>
            </Tooltip>
          </Marker>
        )}

        {landingAirport && landingAirport.id !== departureAirport?.id && (
          <Marker position={[landingAirport.lat, landingAirport.lon]} icon={L.divIcon({
            className: 'landing-plane',
            html: `
              <div style="position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center;">
                <div style="background: #10b981; width: 12px; height: 12px; border-radius: 50%; box-shadow: 0 0 20px rgba(16, 185, 129, 0.9), 0 0 40px rgba(16, 185, 129, 0.5); position: relative; z-index: 2;"></div>
                <div style="position: absolute; width: 35px; height: 35px; border: 2px solid #10b981; border-radius: 50%; animation: radar-pulse 2s infinite; opacity: 0.6; pointer-events: none; z-index: 1;"></div>
              </div>
            `,
            iconSize: [35, 35],
            iconAnchor: [17.5, 17.5]
          })}>
            <Tooltip direction="top" offset={[0, -10]} opacity={1} permanent={false}>
              <span className="waypoint-label" style={{ fontSize: '0.75rem', fontWeight: 700, color: '#10b981' }}>
                LANDING: {landingAirport.id} - {landingAirport.name}
              </span>
            </Tooltip>
          </Marker>
        )}

        {position && (
          <Marker
            position={position}
            icon={createAircraftIcon(getRotation(history), true)}
            zIndexOffset={1000}
          />
        )}
      </MapContainer>
    </div>
  );
};

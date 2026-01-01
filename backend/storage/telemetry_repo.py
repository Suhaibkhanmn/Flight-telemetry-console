from backend.core.models import TelemetryPacket
from backend.storage.database import get_conn


def insert(packet: TelemetryPacket, flight_id: int | None) -> int:
    conn = get_conn()
    cur = conn.cursor()
    cur.execute(
        """
        INSERT INTO telemetry (
            timestamp,
            lat,
            lon,
            altitude_m,
            speed_kmh,
            battery_pct,
            battery_temp_c,
            flight_phase,
            system_status,
            flight_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """,
        (
            packet.timestamp.isoformat(),
            packet.lat,
            packet.lon,
            packet.altitude_m,
            packet.speed_kmh,
            packet.battery_pct,
            packet.battery_temp_c,
            packet.flight_phase.value,
            packet.system_status.value,
            flight_id,
        ),
    )
    telemetry_id = cur.lastrowid
    conn.commit()
    conn.close()
    return telemetry_id


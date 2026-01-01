from datetime import datetime, timezone
from backend.storage.database import get_conn

def insert_anomaly(
    flight_id: int | None,
    telemetry_id: int | None,
    anomaly_type: str
):
    conn = get_conn()
    cur = conn.cursor()
    cur.execute("""
        INSERT INTO anomalies (
            flight_id, telemetry_id, anomaly_type, timestamp
        ) VALUES (?, ?, ?, ?)
    """, (
        flight_id,
        telemetry_id,
        anomaly_type,
        datetime.now(timezone.utc).isoformat()
    ))
    conn.commit()
    conn.close()

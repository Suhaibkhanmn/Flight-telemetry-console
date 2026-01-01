from fastapi import APIRouter

from backend.core.anomaly_rules import evaluate
from backend.core.flight_state import FlightState
from backend.core.models import TelemetryPacket
from backend.storage.anomaly_repo import insert_anomaly
from backend.storage.database import get_conn
from backend.storage.telemetry_repo import insert
from backend.websocket.telemetry_ws import TelemetryHub


router = APIRouter()


def create_router(hub: TelemetryHub, state: FlightState) -> APIRouter:
    @router.post("/telemetry")
    async def ingest(packet: TelemetryPacket):
        """Ingest telemetry packet from simulator or other sources."""
        # 1. Try to get flight_id from packet
        flight_id = packet.flight_id

        # 2. If missing, try to infer from single active flight
        if flight_id is None:
            active = state.get_active()
            if len(active) == 1:
                flight_id = list(active)[0]
            elif len(active) == 0:
                print("[WARN] Ingested packet but no active flight found")
                return {"status": "ignored_no_active_flight"}
            else:
                # Multiple active flights, ambiguity
                # In a real system, we'd reject. For now, we'll log warn and pick one (or fail)
                print(f"[WARN] multiple active flights {active}, packet has no ID. Dropping.")
                return {"status": "ignored_ambiguous_flight"}

        telemetry_id = insert(packet, flight_id)

        anomalies = evaluate(packet)
        for anomaly in anomalies:
            insert_anomaly(flight_id, telemetry_id, anomaly.value)

        # Fan-out to any dashboard clients
        await hub.broadcast_json(packet.model_dump_json())
        
        # Log successful ingestion (optional, remove in production if too verbose)
        if telemetry_id % 10 == 0:  # Log every 10th packet
            print(f"[INGEST] Packet #{telemetry_id} | Flight: {flight_id} | Alt: {packet.altitude_m:.0f}m | Battery: {packet.battery_pct:.1f}%")
        
        return {"status": "ok"}

    @router.get("/flights/{flight_id}/telemetry")
    def get_flight_telemetry(flight_id: int):
        conn = get_conn()
        cur = conn.cursor()

        cur.execute(
            """
            SELECT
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
            FROM telemetry
            WHERE flight_id = ?
            ORDER BY timestamp ASC
            """,
            (flight_id,),
        )

        rows = cur.fetchall()
        conn.close()

        return [
            {
                "timestamp": r[0],
                "lat": r[1],
                "lon": r[2],
                "altitude_m": r[3],
                "speed_kmh": r[4],
                "battery_pct": r[5],
                "battery_temp_c": r[6],
                "flight_phase": r[7],
                "system_status": r[8],
                "flight_id": r[9],
            }
            for r in rows
        ]

    return router


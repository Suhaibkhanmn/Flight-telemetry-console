from fastapi import APIRouter, HTTPException

from backend.core.flight_state import FlightState
from backend.storage.database import get_conn
from backend.storage.flight_repo import end_flight, start_flight


router = APIRouter()


def create_flights_router(state: FlightState) -> APIRouter:
    @router.post("/flights/start")
    def start(name: str):
        # Allow multiple concurrent flights
        flight_id = start_flight(name)
        state.start(flight_id)
        return {"flight_id": int(flight_id)}

    @router.post("/flights/end")
    def end(flight_id: int):
        # End a specific flight
        state.end(flight_id)
        end_flight(flight_id)
        return {"status": "ended", "flight_id": flight_id}

    @router.get("/flights")
    def list_flights():
        conn = get_conn()
        cur = conn.cursor()

        cur.execute(
            """
            SELECT id, name, start_time, end_time
            FROM flights
            ORDER BY start_time DESC
            """
        )

        rows = cur.fetchall()
        conn.close()

        return [
            {
                "id": r[0],
                "name": r[1],
                "start_time": r[2],
                "end_time": r[3],
            }
            for r in rows
        ]

    @router.get("/flights/{flight_id}/anomalies")
    def get_flight_anomalies(flight_id: int):
        conn = get_conn()
        cur = conn.cursor()

        cur.execute(
            """
            SELECT
                anomaly_type,
                timestamp,
                telemetry_id
            FROM anomalies
            WHERE flight_id = ?
            ORDER BY timestamp ASC
            """,
            (flight_id,),
        )

        rows = cur.fetchall()
        conn.close()

        return [
            {
                "anomaly_type": r[0],
                "timestamp": r[1],
                "telemetry_id": r[2],
            }
            for r in rows
        ]

    return router


from fastapi import FastAPI, WebSocket
from fastapi.middleware.cors import CORSMiddleware

from backend.api.flights import create_flights_router
from backend.api.telemetry_http import create_router
from backend.api.health import router as health_router
from backend.core.flight_state import FlightState
from backend.storage.database import init_db
from backend.websocket.telemetry_ws import TelemetryHub


app = FastAPI(title="Flight Telemetry Backend")

# Allow your React dev server (or other local clients) to connect
# Note: CORS doesn't apply to WebSockets, but we allow it for HTTP APIs
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialise database once at startup
init_db()

hub = TelemetryHub()
flight_state = FlightState()

app.include_router(health_router, prefix="/api")
app.include_router(create_router(hub, flight_state), prefix="/api")
app.include_router(create_flights_router(flight_state), prefix="/api")



@app.websocket("/ws/telemetry")
async def telemetry_ws(ws: WebSocket, flight_id: int | None = None):
    """WebSocket endpoint for real-time telemetry broadcast.
    
    Clients connect here to receive live telemetry packets.
    The server broadcasts packets as they are ingested.
    
    Optional query parameter: ?flight_id=123
    """
    await ws.accept()
    await hub.connect(ws, flight_id)
    
    try:
        # This server WS is broadcast-only (clients receive telemetry).
        while True:
            try:
                await ws.receive_text()  # keepalive
            except Exception:
                break
    except Exception as e:
        print(f"[WebSocket] Connection error: {e}")
    finally:
        hub.disconnect(ws, flight_id)


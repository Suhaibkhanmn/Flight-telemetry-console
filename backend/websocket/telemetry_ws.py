from __future__ import annotations

import json
from typing import Dict, Set

from fastapi import WebSocket


class TelemetryHub:
    def __init__(self) -> None:
        # Map flight_id -> Set of WebSockets
        # flight_id of None means "all flights"
        self.clients: Dict[int | None, Set[WebSocket]] = {None: set()}

    async def connect(self, ws: WebSocket, flight_id: int | None = None) -> None:
        """Add a WebSocket client to the broadcast list."""
        if flight_id not in self.clients:
            self.clients[flight_id] = set()
        self.clients[flight_id].add(ws)
        print(f"[TelemetryHub] Client connected to flight {flight_id}. Total clients for this flight: {len(self.clients[flight_id])}")

    def disconnect(self, ws: WebSocket, flight_id: int | None = None) -> None:
        """Remove a WebSocket client from the broadcast list."""
        if flight_id in self.clients:
            self.clients[flight_id].discard(ws)
            if not self.clients[flight_id] and flight_id is not None:
                del self.clients[flight_id]
        print(f"[TelemetryHub] Client disconnected from flight {flight_id}.")

    async def broadcast_json(self, payload: str) -> None:
        """Broadcast telemetry to relevant clients."""
        try:
            data = json.loads(payload)
            packet_flight_id = data.get("flight_id")
        except Exception:
            packet_flight_id = None

        # Clients interested in this specific flight
        targets = set()
        if packet_flight_id in self.clients:
            targets.update(self.clients[packet_flight_id])
        
        # Clients interested in ALL flights
        if None in self.clients:
            targets.update(self.clients[None])

        if not targets:
            return

        dead = []
        for ws in list(targets):
            try:
                await ws.send_text(payload)
            except Exception:
                dead.append(ws)
        
        for ws in dead:
            # Need to find which set this WS belongs to
            for fid in list(self.clients.keys()):
                self.disconnect(ws, fid)


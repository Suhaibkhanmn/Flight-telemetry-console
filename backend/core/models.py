from datetime import datetime
from enum import Enum

from pydantic import BaseModel


class FlightPhase(str, Enum):
    GROUND = "GROUND"
    TAKEOFF = "TAKEOFF"
    CLIMB = "CLIMB"
    CRUISE = "CRUISE"
    DESCENT = "DESCENT"
    LANDING = "LANDING"


class SystemStatus(str, Enum):
    OK = "OK"
    WARNING = "WARNING"
    CRITICAL = "CRITICAL"


class TelemetryPacket(BaseModel):
    timestamp: datetime
    lat: float
    lon: float
    altitude_m: float
    speed_kmh: float
    battery_pct: float
    battery_temp_c: float
    flight_phase: FlightPhase
    system_status: SystemStatus
    flight_id: int | None = None


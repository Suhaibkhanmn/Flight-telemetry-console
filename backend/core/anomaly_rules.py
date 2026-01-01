from enum import Enum
from backend.core.models import TelemetryPacket


class AnomalyType(str,Enum):
    BATTERY_LOW = "BATTERY_LOW"
    BATTERY_CRITICAL = "BATTERY_CRITICAL"
    TEMP_HIGH = "TEMP_HIGH"
    TEMP_CRITICAL = "TEMP_CRITICAL"

def evaluate(packet: TelemetryPacket) -> list[AnomalyType]:
    anomalies = []

    if packet.battery_pct < 20:
        anomalies.append(AnomalyType.BATTERY_LOW)

    if packet.battery_pct < 10:
        anomalies.append(AnomalyType.BATTERY_CRITICAL)

    if packet.battery_temp_c > 50:
        anomalies.append(AnomalyType.TEMP_HIGH)

    if packet.battery_temp_c > 60:
        anomalies.append(AnomalyType.TEMP_CRITICAL)

    return anomalies


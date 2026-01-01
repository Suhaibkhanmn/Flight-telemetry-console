import asyncio
import aiohttp
import json
import random
from datetime import datetime, timezone

from simulator.config import BACKEND_HTTP_INGEST_URL, TICK_SECONDS
from simulator.flight_profiles import generate_random_profile, interpolate_path

# Config
NUM_AIRCRAFT = 3
BASE_URL = BACKEND_HTTP_INGEST_URL.replace("/telemetry", "")  # Extract base URL
FLIGHTS_START_URL = f"{BASE_URL}/flights/start"
FLIGHTS_END_URL = f"{BASE_URL}/flights/end"


def flight_phase(progress: float) -> str:
    if progress < 0.05: return "TAKEOFF"
    if progress < 0.25: return "CLIMB"
    if progress < 0.70: return "CRUISE"
    if progress < 0.90: return "DESCENT"
    return "LANDING"

def altitude_for_phase(phase: str, progress: float) -> float:
    cruise_alt = 1200.0
    if phase == "TAKEOFF": return 30 + progress * 400
    if phase == "CLIMB": return 200 + (progress * 1.2) * 1200
    if phase == "CRUISE": return cruise_alt + random.uniform(-15, 15)
    if phase == "DESCENT": return max(50.0, cruise_alt * (1.0 - (progress - 0.70) / 0.20) + random.uniform(-10, 10))
    if phase == "LANDING": return max(0.0, 120.0 * (1.0 - (progress - 0.90) / 0.10))
    return 0.0

def speed_for_phase(phase: str) -> float:
    if phase in ("TAKEOFF", "CLIMB"): return random.uniform(110, 160)
    if phase == "CRUISE": return random.uniform(140, 180)
    if phase == "DESCENT": return random.uniform(120, 165)
    if phase == "LANDING": return random.uniform(60, 120)
    return 0.0

def system_status(battery_pct: float, battery_temp_c: float) -> str:
    if battery_pct < 10 or battery_temp_c > 60: return "CRITICAL"
    if battery_pct < 20 or battery_temp_c > 50: return "WARNING"
    return "OK"


async def run_aircraft(aircraft_idx: int):
    """Runs a single aircraft simulation lifecycle."""
    async with aiohttp.ClientSession() as session:
        while True:
            # Generate new profile
            profile = generate_random_profile(duration_s=random.randint(180, 300))
            flight_id = None
            
            print(f"[AIRCRAFT {aircraft_idx}] Preparing flight {profile.name}")

            # START FLIGHT
            try:
                async with session.post(FLIGHTS_START_URL, params={"name": profile.name}) as resp:
                    if resp.status != 200:
                        print(f"[ERROR] Failed to start flight: {await resp.text()}")
                        await asyncio.sleep(5)
                        continue
                    data = await resp.json()
                    flight_id = data["flight_id"]
                    print(f"[AIRCRAFT {aircraft_idx}] Flight {profile.name} (ID: {flight_id}) STARTED")
            except Exception as e:
                print(f"[ERROR] Backend unreachable: {e}. Retrying in 5s...")
                await asyncio.sleep(5)
                continue

            # SIMULATION LOOP
            battery = 100.0
            temp = 33.0
            
            for step in range(profile.duration_s):
                lat, lon, prog = interpolate_path(profile, step)
                phase = flight_phase(prog)

                battery = max(0.0, battery - random.uniform(0.02, 0.08)) # Slower drain
                temp = max(20.0, temp + random.uniform(-0.2, 0.4))
                if random.random() < 0.005: temp += random.uniform(5, 10) # Rare anomaly

                packet = {
                    "timestamp": datetime.now(timezone.utc).isoformat(),
                    "lat": float(lat),
                    "lon": float(lon),
                    "altitude_m": float(altitude_for_phase(phase, prog)),
                    "speed_kmh": float(speed_for_phase(phase)),
                    "battery_pct": float(round(battery, 2)),
                    "battery_temp_c": float(round(temp, 2)),
                    "flight_phase": phase,
                    "system_status": system_status(battery, temp),
                    "flight_id": flight_id
                }

                # SEND TELEMETRY
                try:
                    async with session.post(BACKEND_HTTP_INGEST_URL, json=packet) as resp:
                        if resp.status != 200:
                            print(f"[WARN] Telemetry rejected: {resp.status}")
                except Exception as e:
                    print(f"[ERROR] Telemetry failed: {e}")

                if step % 20 == 0:
                    print(f"[AIRCRAFT {aircraft_idx}] ID {flight_id} | Phase: {phase} | Alt: {packet['altitude_m']:.0f}m")

                await asyncio.sleep(TICK_SECONDS)

            # END FLIGHT
            try:
                async with session.post(FLIGHTS_END_URL, params={"flight_id": flight_id}) as resp:
                    print(f"[AIRCRAFT {aircraft_idx}] Flight {flight_id} ENDED")
            except Exception as e:
                print(f"[ERROR] Failed to end flight {flight_id}: {e}")

            # Cooldown before next flight
            await asyncio.sleep(random.randint(5, 15))

async def main():
    print(f"Starting Multi-Aircraft Simulator ({NUM_AIRCRAFT} planes)")
    print(f"Backend: {BACKEND_HTTP_INGEST_URL}")
    
    tasks = [run_aircraft(i) for i in range(1, NUM_AIRCRAFT + 1)]
    await asyncio.gather(*tasks)

if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\nSimulator stopped.")

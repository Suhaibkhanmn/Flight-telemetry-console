from __future__ import annotations

import math
import random
from dataclasses import dataclass
from typing import List, Tuple

@dataclass(frozen=True)
class Waypoint:
    lat: float
    lon: float

@dataclass(frozen=True)
class FlightProfile:
    name: str
    path: List[Waypoint]
    duration_s: int

def generate_random_profile(center_lat=12.9716, center_lon=77.5946, radius_km=50, duration_s=180) -> FlightProfile:
    """Generates a random smooth flight path around a center point."""
    
    # 1. Generate 3-5 control points
    num_points = random.randint(3, 5)
    points = []
    
    # Random start point
    angle = random.uniform(0, 2 * math.pi)
    dist = random.uniform(0.2, 1.0) * radius_km
    lat_offset = (dist / 111.0) * math.cos(angle)
    lon_offset = (dist / 111.0) * math.sin(angle) / math.cos(math.radians(center_lat))
    points.append(Waypoint(center_lat + lat_offset, center_lon + lon_offset))
    
    # Generate subsequent points adding some flow
    for i in range(1, num_points):
        prev = points[-1]
        # Bias direction to avoid backtracking too much
        angle += random.uniform(-1.0, 1.0) # deviation
        dist = random.uniform(20, 60) # km leg
        lat_offset = (dist / 111.0) * math.cos(angle)
        lon_offset = (dist / 111.0) * math.sin(angle) / math.cos(math.radians(prev.lat))
        points.append(Waypoint(prev.lat + lat_offset, prev.lon + lon_offset))
        
    return FlightProfile(
        name=f"FLT-{random.randint(100, 999)}",
        path=points,
        duration_s=duration_s
    )

def lerp(a: float, b: float, t: float) -> float:
    return a + (b - a) * t

def catmull_rom(p0, p1, p2, p3, t):
    """Catmull-Rom spline interpolation for smoother paths."""
    t2 = t * t
    t3 = t2 * t
    
    v0 = (p2 - p0) * 0.5
    v1 = (p3 - p1) * 0.5
    
    return (2 * p1 - 2 * p2 + v0 + v1) * t3 + (-3 * p1 + 3 * p2 - 2 * v0 - v1) * t2 + v0 * t + p1

def interpolate_path(profile: FlightProfile, step: int) -> Tuple[float, float, float]:
    """Returns lat, lon, progress(0..1) using simple linear interpolation between waypoints."""
    # Simplified logic: Treat path as segments
    total_segments = len(profile.path) - 1
    if total_segments < 1:
        return profile.path[0].lat, profile.path[0].lon, 1.0
        
    progress = min(1.0, max(0.0, step / max(1, profile.duration_s - 1)))
    
    # Map global progress to a specific segment
    segment_float = progress * total_segments
    segment_idx = int(segment_float)
    segment_t = segment_float - segment_idx
    
    if segment_idx >= total_segments:
        segment_idx = total_segments - 1
        segment_t = 1.0
        
    p1 = profile.path[segment_idx]
    p2 = profile.path[segment_idx + 1]
    
    lat = lerp(p1.lat, p2.lat, segment_t)
    lon = lerp(p1.lon, p2.lon, segment_t)
    
    return lat, lon, progress

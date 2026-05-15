"""
gps_spoof.py — GPS Spoofing Event Generator
Generates realistic GPS spoofing scenarios and simulated live events.
"""
import random
import time
import uuid
from datetime import datetime, timezone

# ---------------------------------------------------------------------------
# Hardcoded realistic GPS spoofing scenarios (used as base events)
# ---------------------------------------------------------------------------
BASE_SCENARIOS = [
    {
        "country": "Iran",
        "description": "Aircraft GPS spoofing near Tehran Mehrabad Airport",
        "spoof_origin_lat": 35.6892,
        "spoof_origin_lng": 51.3890,
        "victim_lat": 35.6861,
        "victim_lng": 51.3131,
        "device_type": "aircraft",
        "affected_count_range": (3, 12),
        "signal_strength_delta_range": (-18, -8),
    },
    {
        "country": "Russia",
        "description": "Maritime GPS spoofing in Black Sea near Crimea",
        "spoof_origin_lat": 45.3500,
        "spoof_origin_lng": 33.3000,
        "victim_lat": 44.9521,
        "victim_lng": 33.3941,
        "device_type": "ship",
        "affected_count_range": (5, 30),
        "signal_strength_delta_range": (-22, -10),
    },
    {
        "country": "China",
        "description": "Vessel spoofing in South China Sea (Spratly Islands)",
        "spoof_origin_lat": 9.5500,
        "spoof_origin_lng": 114.2000,
        "victim_lat": 9.6833,
        "victim_lng": 114.3500,
        "device_type": "ship",
        "affected_count_range": (10, 50),
        "signal_strength_delta_range": (-25, -12),
    },
    {
        "country": "North Korea",
        "description": "Cross-border drone GPS spoofing near DMZ",
        "spoof_origin_lat": 38.2744,
        "spoof_origin_lng": 127.2422,
        "victim_lat": 37.9800,
        "victim_lng": 126.9800,
        "device_type": "drone",
        "affected_count_range": (1, 8),
        "signal_strength_delta_range": (-30, -15),
    },
    {
        "country": "Unknown",
        "description": "Civilian phone GPS spoofing in central Moscow",
        "spoof_origin_lat": 55.7558,
        "spoof_origin_lng": 37.6173,
        "victim_lat": 55.7570,
        "victim_lng": 37.6177,
        "device_type": "phone",
        "affected_count_range": (100, 2000),
        "signal_strength_delta_range": (-12, -4),
    },
]

# ---------------------------------------------------------------------------
# Cache of generated events
# ---------------------------------------------------------------------------
_spoof_events: list = []
_MAX_EVENTS = 100


def _jitter(value: float, amount: float = 0.05) -> float:
    """Add a small random jitter to a coordinate."""
    return round(value + random.uniform(-amount, amount), 6)


def generate_event() -> dict:
    """Generate a new GPS spoofing event (called by scheduler every 15 sec)."""
    scenario = random.choice(BASE_SCENARIOS)

    # Spoof coords = victim location shifted by 0.01–0.5 degrees
    spoofed_lat = _jitter(scenario["victim_lat"], random.uniform(0.01, 0.5))
    spoofed_lng = _jitter(scenario["victim_lng"], random.uniform(0.01, 0.5))

    event = {
        "id": str(uuid.uuid4()),
        "country": scenario["country"],
        "description": scenario["description"],
        "spoof_origin_lat": _jitter(scenario["spoof_origin_lat"], 0.02),
        "spoof_origin_lng": _jitter(scenario["spoof_origin_lng"], 0.02),
        "victim_lat": _jitter(scenario["victim_lat"], 0.01),
        "victim_lng": _jitter(scenario["victim_lng"], 0.01),
        "real_lat": _jitter(scenario["victim_lat"], 0.005),
        "real_lng": _jitter(scenario["victim_lng"], 0.005),
        "spoofed_lat": spoofed_lat,
        "spoofed_lng": spoofed_lng,
        "device_type": scenario["device_type"],
        "signal_strength_delta": random.randint(*scenario["signal_strength_delta_range"]),
        "affected_count": random.randint(*scenario["affected_count_range"]),
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }

    _spoof_events.append(event)
    # Keep only the last _MAX_EVENTS
    if len(_spoof_events) > _MAX_EVENTS:
        _spoof_events.pop(0)

    return event


def get_events() -> list:
    """Return all cached spoofing events (newest first)."""
    return list(reversed(_spoof_events))


def initialize():
    """Pre-populate with some initial events so the panel isn't empty on load."""
    for _ in range(5):
        generate_event()

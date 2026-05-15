"""
feeds.py — Free Threat Intelligence API Polling
Polls public threat feeds every 60 seconds (called by APScheduler).
All API keys are optional — module gracefully skips if key is absent.
"""
import os
import random
import uuid
import logging
from datetime import datetime, timezone

import requests

logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Shared in-memory threat cache
# ---------------------------------------------------------------------------
_threat_cache: list = []
_MAX_THREATS = 500

# ---------------------------------------------------------------------------
# IP → Geo lookup via ip-api.com (free, no key)
# ---------------------------------------------------------------------------
_geo_cache: dict = {}


def _geolocate(ip: str) -> dict | None:
    """Convert an IP address to lat/lng/country using ip-api.com."""
    if ip in _geo_cache:
        return _geo_cache[ip]
    try:
        r = requests.get(f"http://ip-api.com/json/{ip}", timeout=5)
        if r.status_code == 200:
            data = r.json()
            if data.get("status") == "success":
                result = {
                    "lat": data["lat"],
                    "lng": data["lon"],
                    "country": data["country"],
                    "country_code": data["countryCode"],
                }
                _geo_cache[ip] = result
                return result
    except Exception as e:
        logger.debug(f"Geo lookup failed for {ip}: {e}")
    return None


def _make_event(source_geo: dict, target_geo: dict, threat_type: str, severity: int = None) -> dict:
    """Build a normalized threat event dict."""
    return {
        "id": str(uuid.uuid4()),
        "source_country": source_geo.get("country", "Unknown"),
        "source_lat": source_geo.get("lat", 0),
        "source_lng": source_geo.get("lng", 0),
        "target_country": target_geo.get("country", "Unknown"),
        "target_lat": target_geo.get("lat", 0),
        "target_lng": target_geo.get("lng", 0),
        "threat_type": threat_type,
        "severity": severity or random.randint(3, 9),
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


# ---------------------------------------------------------------------------
# Feodo Tracker — Botnet C2 IPs (no key)
# ---------------------------------------------------------------------------
def _poll_feodo():
    try:
        r = requests.get(
            "https://feodotracker.abuse.ch/downloads/ipblocklist.json",
            timeout=15,
        )
        if r.status_code != 200:
            return
        data = r.json()
        items = data if isinstance(data, list) else data.get("results", [])
        sampled = random.sample(items, min(10, len(items)))
        for item in sampled:
            ip = item.get("ip_address") or item.get("ip")
            if not ip:
                continue
            src_geo = _geolocate(ip)
            if not src_geo:
                continue
            # Target is a western country — randomize
            target_geo = random.choice(_WESTERN_GEOS)
            event = _make_event(src_geo, target_geo, "Botnet", random.randint(5, 9))
            _threat_cache.append(event)
        logger.info(f"Feodo: added {len(sampled)} botnet events")
    except Exception as e:
        logger.warning(f"Feodo poll failed: {e}")


# ---------------------------------------------------------------------------
# URLhaus — Recent malware URLs (no key)
# ---------------------------------------------------------------------------
def _poll_urlhaus():
    try:
        r = requests.post(
            "https://urlhaus-api.abuse.ch/v1/urls/recent/",
            data={"limit": 20},
            timeout=15,
        )
        if r.status_code != 200:
            return
        data = r.json()
        urls = data.get("urls", [])
        for item in urls[:10]:
            ip = item.get("host", "")
            if not ip or "/" in ip:
                # Extract just the IP/hostname portion
                ip = ip.split("/")[0].split(":")[0]
            src_geo = _geolocate(ip)
            if not src_geo:
                continue
            target_geo = random.choice(_WESTERN_GEOS)
            event = _make_event(src_geo, target_geo, "Malware", random.randint(4, 8))
            _threat_cache.append(event)
        logger.info("URLhaus: added malware events")
    except Exception as e:
        logger.warning(f"URLhaus poll failed: {e}")


# ---------------------------------------------------------------------------
# AbuseIPDB — Blacklisted IPs (optional key)
# ---------------------------------------------------------------------------
def _poll_abuseipdb():
    key = os.getenv("ABUSEIPDB_KEY", "")
    if not key:
        return
    try:
        r = requests.get(
            "https://api.abuseipdb.com/api/v2/blacklist",
            headers={"Key": key, "Accept": "application/json"},
            params={"confidenceMinimum": 90, "limit": 20},
            timeout=15,
        )
        if r.status_code != 200:
            return
        data = r.json().get("data", [])
        for item in data[:10]:
            ip = item.get("ipAddress", "")
            src_geo = _geolocate(ip)
            if not src_geo:
                continue
            target_geo = random.choice(_WESTERN_GEOS)
            threat_type = random.choice(["DDoS", "Malware", "Botnet"])
            event = _make_event(src_geo, target_geo, threat_type, random.randint(6, 10))
            _threat_cache.append(event)
        logger.info("AbuseIPDB: added events")
    except Exception as e:
        logger.warning(f"AbuseIPDB poll failed: {e}")


# ---------------------------------------------------------------------------
# AlienVault OTX — Threat pulses (optional key)
# ---------------------------------------------------------------------------
def _poll_otx():
    key = os.getenv("OTX_KEY", "")
    if not key:
        return
    try:
        r = requests.get(
            "https://otx.alienvault.com/api/v1/pulses/subscribed",
            headers={"X-OTX-API-KEY": key},
            params={"limit": 5},
            timeout=15,
        )
        if r.status_code != 200:
            return
        pulses = r.json().get("results", [])
        for pulse in pulses:
            indicators = pulse.get("indicators", [])
            for ind in indicators[:3]:
                if ind.get("type") not in ("IPv4", "IPv6"):
                    continue
                ip = ind.get("indicator", "")
                src_geo = _geolocate(ip)
                if not src_geo:
                    continue
                target_geo = random.choice(_WESTERN_GEOS)
                event = _make_event(src_geo, target_geo, "APT", random.randint(7, 10))
                _threat_cache.append(event)
        logger.info("OTX: added pulse events")
    except Exception as e:
        logger.warning(f"OTX poll failed: {e}")


# ---------------------------------------------------------------------------
# Fallback: generate a random mock event from global known threat actors
# ---------------------------------------------------------------------------
_KNOWN_THREAT_GEOS = [
    {"country": "China", "lat": 35.8617, "lng": 104.1954, "country_code": "CN"},
    {"country": "Russia", "lat": 61.5240, "lng": 105.3188, "country_code": "RU"},
    {"country": "Iran", "lat": 32.4279, "lng": 53.6880, "country_code": "IR"},
    {"country": "North Korea", "lat": 40.3399, "lng": 127.5101, "country_code": "KP"},
    {"country": "Brazil", "lat": -14.2350, "lng": -51.9253, "country_code": "BR"},
    {"country": "Vietnam", "lat": 14.0583, "lng": 108.2772, "country_code": "VN"},
    {"country": "Nigeria", "lat": 9.0820, "lng": 8.6753, "country_code": "NG"},
    {"country": "Ukraine", "lat": 48.3794, "lng": 31.1656, "country_code": "UA"},
    {"country": "Romania", "lat": 45.9432, "lng": 24.9668, "country_code": "RO"},
    {"country": "India", "lat": 20.5937, "lng": 78.9629, "country_code": "IN"},
]

_WESTERN_GEOS = [
    {"country": "United States", "lat": 37.0902, "lng": -95.7129, "country_code": "US"},
    {"country": "Germany", "lat": 51.1657, "lng": 10.4515, "country_code": "DE"},
    {"country": "United Kingdom", "lat": 55.3781, "lng": -3.4360, "country_code": "GB"},
    {"country": "France", "lat": 46.2276, "lng": 2.2137, "country_code": "FR"},
    {"country": "Japan", "lat": 36.2048, "lng": 138.2529, "country_code": "JP"},
    {"country": "Australia", "lat": -25.2744, "lng": 133.7751, "country_code": "AU"},
    {"country": "Canada", "lat": 56.1304, "lng": -106.3468, "country_code": "CA"},
    {"country": "South Korea", "lat": 35.9078, "lng": 127.7669, "country_code": "KR"},
    {"country": "Netherlands", "lat": 52.1326, "lng": 5.2913, "country_code": "NL"},
    {"country": "Singapore", "lat": 1.3521, "lng": 103.8198, "country_code": "SG"},
]

_THREAT_TYPES = ["Malware", "Phishing", "DDoS", "Ransomware", "Botnet", "GPS Spoofing"]


def generate_mock_event() -> dict:
    """Generate a single realistic mock threat event."""
    src = random.choice(_KNOWN_THREAT_GEOS)
    tgt = random.choice(_WESTERN_GEOS)
    while tgt["country"] == src.get("country"):
        tgt = random.choice(_WESTERN_GEOS)
    return {
        "id": str(uuid.uuid4()),
        "source_country": src["country"],
        "source_lat": src["lat"] + random.uniform(-2, 2),
        "source_lng": src["lng"] + random.uniform(-2, 2),
        "target_country": tgt["country"],
        "target_lat": tgt["lat"] + random.uniform(-2, 2),
        "target_lng": tgt["lng"] + random.uniform(-2, 2),
        "threat_type": random.choice(_THREAT_TYPES),
        "severity": random.randint(3, 10),
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }


# ---------------------------------------------------------------------------
# Main poll function — called by scheduler every 60 sec
# ---------------------------------------------------------------------------
def poll_all_feeds():
    """Poll all configured threat feeds."""
    logger.info("Polling threat feeds...")
    _poll_feodo()
    _poll_urlhaus()
    _poll_abuseipdb()
    _poll_otx()

    # Trim cache
    if len(_threat_cache) > _MAX_THREATS:
        _threat_cache[:] = _threat_cache[-_MAX_THREATS:]

    logger.info(f"Feed poll complete. Cache size: {len(_threat_cache)}")


def get_threats() -> list:
    """Return cached threats (newest first)."""
    return list(reversed(_threat_cache[-200:]))

"""
app.py — Main Flask Application
Kaspersky-style Threat Map Backend
Run with: python app.py
"""
import os
import time
import random
import threading
import logging
from datetime import datetime, timezone
from collections import Counter

from flask import Flask, jsonify
from flask_socketio import SocketIO
from flask_cors import CORS
from dotenv import load_dotenv

# Load environment variables from .env
load_dotenv(dotenv_path=os.path.join(os.path.dirname(__file__), '..', '.env'))

# ---------------------------------------------------------------------------
# Logging
# ---------------------------------------------------------------------------
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Import backend modules
# ---------------------------------------------------------------------------
import feeds
import scraper
import gps_spoof
import scheduler

# ---------------------------------------------------------------------------
# Flask App Setup
# ---------------------------------------------------------------------------
app = Flask(__name__)
app.config["SECRET_KEY"] = os.getenv("SECRET_KEY", "threat-map-secret")

CORS(app, resources={r"/*": {"origins": "*"}})

socketio = SocketIO(
    app,
    cors_allowed_origins="*",
    async_mode="threading",
    logger=False,
    engineio_logger=False,
)

# ---------------------------------------------------------------------------
# Initialize modules with seed data
# ---------------------------------------------------------------------------
gps_spoof.initialize()

# ---------------------------------------------------------------------------
# Background: Emit new_attack events every 2–3 seconds
# ---------------------------------------------------------------------------
def _attack_emitter():
    """Continuously emits threat events on the /threats namespace."""
    delay_counter = 0
    while True:
        time.sleep(random.uniform(2, 3))
        try:
            # Use real threat data if available, else generate mock
            real_threats = feeds.get_threats()
            if real_threats and delay_counter % 5 != 0:
                event = random.choice(real_threats[-50:])
            else:
                event = feeds.generate_mock_event()

            socketio.emit("new_attack", event, namespace="/threats")
            delay_counter += 1
        except Exception as e:
            logger.error(f"Emitter error: {e}")


# ---------------------------------------------------------------------------
# SocketIO events
# ---------------------------------------------------------------------------
@socketio.on("connect", namespace="/threats")
def on_connect():
    logger.info("Client connected to /threats namespace")


@socketio.on("disconnect", namespace="/threats")
def on_disconnect():
    logger.info("Client disconnected from /threats namespace")


# ---------------------------------------------------------------------------
# REST API Routes
# ---------------------------------------------------------------------------
@app.route("/api/health")
def health():
    return jsonify({
        "status": "ok",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "threat_cache_size": len(feeds.get_threats()),
    })


@app.route("/api/threats")
def get_threats():
    """Return latest cached threat events from feeds + scraper."""
    feed_threats = feeds.get_threats()
    scrape_data = scraper.get_scraped_data()

    # Combine and format
    combined = []
    for t in feed_threats[:100]:
        combined.append(t)

    # Add scraped feodo events
    for item in scrape_data.get("feodo", [])[:10]:
        combined.append({
            "id": f"feodo-{item['host']}",
            "source_country": "Unknown",
            "source_lat": 0,
            "source_lng": 0,
            "target_country": "Multiple",
            "target_lat": 0,
            "target_lng": 0,
            "threat_type": "Botnet",
            "severity": 7,
            "host": item.get("host"),
            "malware": item.get("malware"),
            "timestamp": item.get("timestamp"),
        })

    return jsonify({
        "threats": combined,
        "headlines": scraper.get_headlines(),
        "count": len(combined),
        "timestamp": datetime.now(timezone.utc).isoformat(),
    })


@app.route("/api/stats")
def get_stats():
    """Return aggregated statistics."""
    threats = feeds.get_threats()

    if not threats:
        # Return mock stats when cache is empty
        return jsonify({
            "total_attacks": random.randint(50000, 80000),
            "attacks_per_minute": random.randint(50, 120),
            "top_sources": [
                {"country": "China", "count": random.randint(1000, 3000)},
                {"country": "Russia", "count": random.randint(800, 2000)},
                {"country": "Iran", "count": random.randint(400, 900)},
                {"country": "North Korea", "count": random.randint(200, 600)},
                {"country": "Brazil", "count": random.randint(100, 400)},
            ],
            "top_targets": [
                {"country": "United States", "count": random.randint(2000, 5000)},
                {"country": "Germany", "count": random.randint(800, 2000)},
                {"country": "United Kingdom", "count": random.randint(600, 1500)},
                {"country": "Japan", "count": random.randint(400, 1000)},
                {"country": "France", "count": random.randint(300, 800)},
            ],
            "threat_types": {
                "Malware": random.randint(15000, 25000),
                "DDoS": random.randint(10000, 20000),
                "Phishing": random.randint(8000, 15000),
                "Ransomware": random.randint(5000, 10000),
                "Botnet": random.randint(4000, 8000),
                "GPS Spoofing": random.randint(50, 200),
            },
            "timestamp": datetime.now(timezone.utc).isoformat(),
        })

    src_counter = Counter(t["source_country"] for t in threats)
    tgt_counter = Counter(t["target_country"] for t in threats)
    type_counter = Counter(t["threat_type"] for t in threats)

    return jsonify({
        "total_attacks": len(threats) * 100,  # Scale for display
        "attacks_per_minute": max(1, len(threats) // 10),
        "top_sources": [
            {"country": c, "count": n}
            for c, n in src_counter.most_common(5)
        ],
        "top_targets": [
            {"country": c, "count": n}
            for c, n in tgt_counter.most_common(5)
        ],
        "threat_types": dict(type_counter),
        "timestamp": datetime.now(timezone.utc).isoformat(),
    })


@app.route("/api/gps-spoofing")
def get_gps_spoofing():
    """Return GPS spoofing incidents."""
    events = gps_spoof.get_events()
    return jsonify({
        "events": events,
        "active_count": len(events),
        "timestamp": datetime.now(timezone.utc).isoformat(),
    })


# ---------------------------------------------------------------------------
# Entry Point
# ---------------------------------------------------------------------------
if __name__ == "__main__":
    port = int(os.getenv("FLASK_PORT", 5000))
    debug = os.getenv("FLASK_DEBUG", "true").lower() == "true"

    # Start APScheduler background jobs
    scheduler.start(socketio, feeds, scraper, gps_spoof)

    # Start the attack emitter in a background greenlet
    socketio.start_background_task(_attack_emitter)

    logger.info(f"Starting Flask-SocketIO server on port {port}")
    socketio.run(app, host="0.0.0.0", port=port, debug=debug, use_reloader=False, allow_unsafe_werkzeug=True)

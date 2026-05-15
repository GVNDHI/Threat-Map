# 🛡️ Threat Intelligence Map

A Kaspersky-style live cybersecurity threat visualization powered by Flask + React.

## Quick Start

### 1. Backend (Flask)

```bash
cd server
pip install -r requirements.txt
python app.py
```

The Flask server starts on **http://localhost:5000**

### 2. Frontend (React + Vite)

```bash
# from project root
npm install
npm run dev
```

Open **http://localhost:5173**

---

## API Keys (All Optional)

The app works out-of-the-box with realistic mock data. Add keys for live threat feeds:

| Service | Free Tier | Get Key At |
|---|---|---|
| **AbuseIPDB** | 1,000 req/day | https://www.abuseipdb.com/account/api |
| **GreyNoise** | Community free | https://www.greynoise.io/viz/account |
| **AlienVault OTX** | Unlimited free | https://otx.alienvault.com/api |

Add keys to `.env`:
```env
ABUSEIPDB_KEY=your_key
GREYNOISE_KEY=your_key
OTX_KEY=your_key
```

---

## GPS Spoofing Simulation

The GPS module (`server/gps_spoof.py`) simulates 5 real-world spoofing scenarios:

| Actor | Target | Device Type |
|---|---|---|
| Iran | Aircraft near Tehran Mehrabad Airport | ✈️ Aircraft |
| Russia | Ships in Black Sea (near Crimea) | 🚢 Ship |
| China | Vessels in South China Sea (Spratly Islands) | 🚢 Ship |
| North Korea | South Korean border drones | 🛸 Drone |
| Unknown | Civilian phones in Moscow | 📱 Phone |

New events generate every **15 seconds** via APScheduler and are emitted over WebSocket.

---

## Adding Custom Threat Feeds

Edit `server/feeds.py` — add a new function:

```python
def _poll_my_feed():
    r = requests.get("https://my-threat-feed.example.com/api/iocs")
    for item in r.json():
        ip = item["ip"]
        geo = _geolocate(ip)
        if geo:
            event = _make_event(geo, random.choice(_WESTERN_GEOS), "Malware")
            _threat_cache.append(event)
```

Then call it inside `poll_all_feeds()`.

---

## Architecture

```
threat-map/
├── server/          ← Flask backend
│   ├── app.py       ← Main app, SocketIO, REST routes
│   ├── feeds.py     ← API polling (Feodo, URLhaus, AbuseIPDB, OTX)
│   ├── scraper.py   ← BeautifulSoup4 web scrapers
│   ├── gps_spoof.py ← GPS spoofing event generator
│   ├── scheduler.py ← APScheduler jobs
│   └── requirements.txt
└── src/             ← React frontend
    ├── components/  ← Globe, TopBar, LeftPanel, RightPanel, etc.
    ├── hooks/       ← useSocket, useLiveThreats
    └── utils/       ← threatColors, geolocate
```

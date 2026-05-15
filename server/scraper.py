"""
scraper.py — Web Scraper using BeautifulSoup4
Scrapes public cybersecurity threat pages every 60 seconds.
"""
import logging
import random
import uuid
from datetime import datetime, timezone

import requests
from bs4 import BeautifulSoup

# Use lxml if available, fall back to the built-in html.parser
try:
    import lxml  # noqa
    _PARSER = "lxml"
except ImportError:
    _PARSER = "html.parser"

logger = logging.getLogger(__name__)

_scrape_cache: dict = {
    "feodo": [],
    "urlhaus": [],
    "tor_nodes": [],
    "threatfox": [],
    "headlines": [],
}


def _get(url: str, timeout: int = 15) -> BeautifulSoup | None:
    try:
        headers = {
            "User-Agent": (
                "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
                "AppleWebKit/537.36 (KHTML, like Gecko) "
                "Chrome/120.0.0.0 Safari/537.36"
            )
        }
        r = requests.get(url, headers=headers, timeout=timeout)
        r.raise_for_status()
        return BeautifulSoup(r.text, _PARSER)
    except Exception as e:
        logger.warning(f"Scrape failed for {url}: {e}")
        return None


# ---------------------------------------------------------------------------
# Feodo Tracker browse page
# ---------------------------------------------------------------------------
def _scrape_feodo():
    soup = _get("https://feodotracker.abuse.ch/browse/")
    if not soup:
        return
    rows = soup.select("table.table tbody tr")
    results = []
    for row in rows[:20]:
        cols = row.find_all("td")
        if len(cols) >= 4:
            results.append({
                "timestamp": cols[0].get_text(strip=True),
                "host": cols[1].get_text(strip=True),
                "port": cols[2].get_text(strip=True),
                "malware": cols[3].get_text(strip=True) if len(cols) > 3 else "Unknown",
                "type": "Botnet",
            })
    _scrape_cache["feodo"] = results
    # Build headlines
    for item in results[:5]:
        _scrape_cache["headlines"].append(
            f"🟢 [BOTNET] C2 server at {item['host']}:{item['port']} ({item['malware']})"
        )
    logger.info(f"Feodo scrape: {len(results)} rows")


# ---------------------------------------------------------------------------
# URLhaus browse page
# ---------------------------------------------------------------------------
def _scrape_urlhaus():
    soup = _get("https://urlhaus.abuse.ch/browse/")
    if not soup:
        return
    rows = soup.select("table.table tbody tr")
    results = []
    for row in rows[:20]:
        cols = row.find_all("td")
        if len(cols) >= 4:
            results.append({
                "timestamp": cols[0].get_text(strip=True),
                "url": cols[1].get_text(strip=True)[:80],
                "status": cols[2].get_text(strip=True),
                "tags": cols[3].get_text(strip=True),
                "type": "Malware",
            })
    _scrape_cache["urlhaus"] = results
    for item in results[:5]:
        _scrape_cache["headlines"].append(
            f"🔴 [MALWARE] {item['url'][:60]} — Status: {item['status']}"
        )
    logger.info(f"URLhaus scrape: {len(results)} rows")


# ---------------------------------------------------------------------------
# TOR exit nodes
# ---------------------------------------------------------------------------
def _scrape_tor_nodes():
    soup = _get("https://www.dan.me.uk/tornodes")
    if not soup:
        return
    pre = soup.find("pre") or soup.find("div", id="node_list")
    if not pre:
        return
    lines = pre.get_text().strip().splitlines()
    nodes = []
    for line in lines[:50]:
        parts = line.strip().split("|")
        if len(parts) >= 2:
            nodes.append({
                "ip": parts[0].strip(),
                "name": parts[1].strip() if len(parts) > 1 else "Unknown",
                "type": "TOR Node",
            })
    _scrape_cache["tor_nodes"] = nodes
    if nodes:
        _scrape_cache["headlines"].append(
            f"🟣 [TOR] {len(nodes)} exit nodes detected — anonymization traffic spike"
        )
    logger.info(f"TOR nodes scrape: {len(nodes)} nodes")


# ---------------------------------------------------------------------------
# ThreatFox IOC browse
# ---------------------------------------------------------------------------
def _scrape_threatfox():
    soup = _get("https://threatfox.abuse.ch/browse/")
    if not soup:
        return
    rows = soup.select("table.table tbody tr")
    results = []
    for row in rows[:20]:
        cols = row.find_all("td")
        if len(cols) >= 5:
            results.append({
                "timestamp": cols[0].get_text(strip=True),
                "ioc": cols[1].get_text(strip=True)[:60],
                "ioc_type": cols[2].get_text(strip=True),
                "malware": cols[3].get_text(strip=True),
                "confidence": cols[4].get_text(strip=True) if len(cols) > 4 else "?",
                "type": "Malware",
            })
    _scrape_cache["threatfox"] = results
    for item in results[:5]:
        _scrape_cache["headlines"].append(
            f"🟠 [IOC] {item['malware']} — {item['ioc_type']}: {item['ioc'][:40]}"
        )
    logger.info(f"ThreatFox scrape: {len(results)} rows")


# ---------------------------------------------------------------------------
# Main scrape function
# ---------------------------------------------------------------------------
def scrape_all():
    """Run all scrapers. Called by APScheduler every 60 sec."""
    logger.info("Starting web scrape cycle...")
    _scrape_cache["headlines"] = []  # Reset headlines each cycle
    _scrape_feodo()
    _scrape_urlhaus()
    _scrape_tor_nodes()
    _scrape_threatfox()
    # Keep headlines trimmed
    _scrape_cache["headlines"] = _scrape_cache["headlines"][:30]
    logger.info("Scrape cycle complete.")


def get_scraped_data() -> dict:
    """Return all scraped data."""
    return _scrape_cache


def get_headlines() -> list:
    """Return ticker headlines."""
    return _scrape_cache.get("headlines", [])

"""
scheduler.py — APScheduler Job Definitions
Defines and starts all background jobs for the threat map backend.
"""
import logging
from apscheduler.schedulers.background import BackgroundScheduler

logger = logging.getLogger(__name__)

_scheduler: BackgroundScheduler | None = None


def start(socketio, feeds_module, scraper_module, gps_spoof_module):
    """
    Start APScheduler with all background jobs.
    Called once from app.py after Flask app is initialized.

    Args:
        socketio: Flask-SocketIO instance (for emitting GPS events)
        feeds_module: server.feeds module
        scraper_module: server.scraper module
        gps_spoof_module: server.gps_spoof module
    """
    global _scheduler
    if _scheduler and _scheduler.running:
        return

    _scheduler = BackgroundScheduler(timezone="UTC")

    # Job 1: Poll threat intelligence feeds every 60 sec
    _scheduler.add_job(
        feeds_module.poll_all_feeds,
        "interval",
        seconds=60,
        id="poll_feeds",
        replace_existing=True,
    )

    # Job 2: Scrape public threat pages every 60 sec
    _scheduler.add_job(
        scraper_module.scrape_all,
        "interval",
        seconds=60,
        id="scrape_all",
        replace_existing=True,
    )

    # Job 3: Generate GPS spoofing event every 15 sec and emit via SocketIO
    def _emit_gps_event():
        event = gps_spoof_module.generate_event()
        socketio.emit("gps_spoof_event", event, namespace="/threats")

    _scheduler.add_job(
        _emit_gps_event,
        "interval",
        seconds=15,
        id="gps_spoof",
        replace_existing=True,
    )

    _scheduler.start()
    logger.info("APScheduler started with 3 jobs (feeds, scraper, gps_spoof)")


def stop():
    """Gracefully stop the scheduler."""
    global _scheduler
    if _scheduler and _scheduler.running:
        _scheduler.shutdown(wait=False)
        logger.info("APScheduler stopped")

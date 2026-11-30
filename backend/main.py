import json
from pathlib import Path

from fastapi import FastAPI, Query

app = FastAPI(
    title="Sentinel API",
    description="Read-only API for Sentinel network security alerts",
    version="1.0.0",
)

PROJECT_DIR = Path(__file__).resolve().parent.parent
ALERT_FILE = PROJECT_DIR / "logs" / "alert_json.txt"


@app.get("/")
def home():
    return {
        "project": "Sentinel",
        "status": "running",
        "message": "Sentinel API is online",
    }


@app.get("/api/alerts")
def get_alerts(limit: int = Query(default=100, ge=1, le=1000)):
    alerts = []

    if not ALERT_FILE.exists():
        return {"count": 0, "alerts": [], "message": "Alert log not found"}

    with ALERT_FILE.open("r", encoding="utf-8") as file:
        for line in file:
            if not line.strip():
                continue

            try:
                alerts.append(json.loads(line))
            except json.JSONDecodeError:
                continue

    # Return the most recent records first.
    alerts.reverse()
    alerts = alerts[:limit]

    return {
        "count": len(alerts),
        "alerts": alerts,
    }

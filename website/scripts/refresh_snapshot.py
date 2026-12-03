"""Refresh the public BikePoint snapshot used by the case-study map.

The page shows a live reading of the same TfL feed the pipeline ingests.
It does not invent the 24-hour demand ranking: that figure exists only after
repeated snapshots land in gold_station_depletion_rate.
"""

import json
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from urllib.request import Request, urlopen

API_URL = "https://api.tfl.gov.uk/BikePoint"
OUT = Path(__file__).resolve().parents[1] / "assets" / "data" / "bikepoints.json"


def prop(station: dict, key: str):
    for item in station.get("additionalProperties") or []:
        if str(item.get("key", "")).lower() == key:
            try:
                return int(float(item.get("value")))
            except (TypeError, ValueError):
                return 0
    return 0


def band(bikes: int) -> str:
    if bikes <= 1:
        return "0-1"
    if bikes <= 3:
        return "2-3"
    if bikes <= 6:
        return "4-6"
    return "7+"


def main() -> None:
    request = Request(API_URL, headers={"User-Agent": "igor-kazantsev-site/1.0"})
    with urlopen(request, timeout=45) as response:
        payload = json.load(response)

    stations = []
    for station in payload:
        lat, lon = station.get("lat"), station.get("lon")
        if lat is None or lon is None:
            continue
        stations.append(
            {
                "name": station.get("commonName"),
                "lat": round(float(lat), 5),
                "lon": round(float(lon), 5),
                "bikes": prop(station, "nbbikes"),
                "spaces": prop(station, "nbspaces"),
                "docks": prop(station, "nbdocks"),
                "empty": prop(station, "nbemptydocks"),
            }
        )

    fetched_at = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(
        json.dumps(
            {
                "source": API_URL,
                "fetchedAt": fetched_at,
                "count": len(stations),
                "stations": stations,
            },
            separators=(",", ":"),
        ),
        encoding="utf-8",
    )
    counts = Counter(band(item["bikes"]) for item in stations)
    print(f"Wrote {len(stations)} stations at {fetched_at} -> {OUT}")
    print(dict(counts))


if __name__ == "__main__":
    main()

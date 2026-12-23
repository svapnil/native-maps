import json
import urllib.request
import urllib.parse
import subprocess
import sys
import re
from pathlib import Path

BASE = (
    "https://hydro.nationalmap.gov/arcgis/rest/"
    "services/nhd/MapServer/6/query"
)

rivers = [
    (
        "Panuwapskewtoq",
        "panuwapskewtoq",
        "Penobscot River",
        "-69.15,44.40,-68.20,45.70",
        90, 220
    ),
    (
        "Newichawannock",
        "newichawannock",
        "Salmon Falls River",
        "-71.15,43.05,-70.65,43.75",
        40, 85
    ),
    (
        "Assabet",
        "assabet",
        "Assabet River",
        "-71.85,42.15,-71.20,42.55",
        35, 80
    )
]

success = []
failed = []

for name, slug, modern, bbox, minimum, maximum in rivers:

    print("\n=== USGS:", name, "===", flush=True)

    output = Path(f"data/labels/{slug}-river.json")
    script = Path(f"scripts/generate-{slug}.py")
    cache = Path(f"research/cache/{slug}-usgs.json")

    if output.exists():
        if json.loads(output.read_text()).get("labels"):
            print("ALREADY GENERATED:", name)
            success.append(name)
            continue

    try:
        if not cache.exists():
            params = {
                "where": f"GNIS_NAME = '{modern}'",
                "geometry": bbox,
                "geometryType": "esriGeometryEnvelope",
                "spatialRel": "esriSpatialRelIntersects",
                "inSR": "4326",
                "outSR": "4326",
                "outFields": "GNIS_NAME",
                "returnGeometry": "true",
                "f": "json"
            }

            url = BASE + "?" + urllib.parse.urlencode(params)

            print("Retrieving USGS centerlines...", flush=True)

            with urllib.request.urlopen(url, timeout=90) as response:
                data = json.load(response)

            if "error" in data:
                raise RuntimeError(data["error"])

            if data.get("exceededTransferLimit"):
                raise RuntimeError("Incomplete USGS response")

            elements = []

            for feature in data.get("features", []):
                for path in feature.get("geometry", {}).get("paths", []):
                    if len(path) < 2:
                        continue

                    elements.append({
                        "type": "way",
                        "id": len(elements) + 1,
                        "geometry": [
                            {"lat": point[1], "lon": point[0]}
                            for point in path
                        ]
                    })

            if not elements:
                raise RuntimeError("USGS returned no geometry")

            cache.parent.mkdir(parents=True, exist_ok=True)

            cache.write_text(json.dumps({
                "elements": elements,
                "geometry_source": "USGS National Hydrography Dataset"
            }))

            print("Retrieved segments:", len(elements))

        s = script.read_text()

        old_cache = f"{slug}-osm.json"
        new_cache = f"{slug}-usgs.json"

        if old_cache not in s:
            raise RuntimeError("Unexpected generator cache path")

        s = s.replace(old_cache, new_cache)

        s = re.sub(
            r"\d+ <= total_km <= \d+",
            f"{minimum} <= total_km <= {maximum}",
            s
        )

        s = s.replace(
            "OpenStreetMap contributors.",
            "USGS National Hydrography Dataset. "
            "https://www.usgs.gov/national-hydrography/"
            "national-hydrography-dataset"
        )

        p = Path(f"scripts/generate-{slug}-usgs.py")
        p.write_text(s)

        result = subprocess.run([sys.executable, str(p)])

        if result.returncode != 0:
            raise RuntimeError("Geometry validation failed")

        if not output.exists():
            raise RuntimeError("No label file generated")

        d = json.loads(output.read_text())

        if not d.get("labels"):
            raise RuntimeError("No labels generated")

        for label in d["labels"]:
            notes = label.get("notes", "")
            notes = re.sub(
                r"River geometry:[^\n]*",
                "",
                notes
            ).strip()

            label["notes"] = (
                notes + "\n\n"
                "River geometry: USGS National Hydrography Dataset. "
                "https://www.usgs.gov/national-hydrography/"
                "national-hydrography-dataset"
            ).strip()

        output.write_text(
            json.dumps(d, ensure_ascii=False, indent=2) + "\n"
        )

        print("SUCCESS:", name, len(d["labels"]), "labels")
        success.append(name)

    except Exception as e:
        print("FAILED:", name, str(e))
        failed.append(name)

print("\n=== USGS RESULTS ===")
print("SUCCESS:", success)
print("FAILED:", failed)

if not success:
    sys.exit("No new river labels generated.")

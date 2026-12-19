import json
import math
import urllib.request
import urllib.parse
import sys
from pathlib import Path
from collections import defaultdict

NAME = "Shankhassick"
OSM_NAME = "Oyster River"
SPACING_KM = 4
BBOX = "43.05,-71.20,43.30,-70.75"

cache = Path("research/cache/shankhassick-osm.json")
cache.parent.mkdir(parents=True, exist_ok=True)

query = f"""
[out:json][timeout:90];
way["waterway"="river"]["name"="{OSM_NAME}"]({BBOX});
out geom;
"""

if cache.exists():
    data = json.loads(cache.read_text())
else:
    print("Retrieving river geometry...", flush=True)

    request = urllib.request.Request(
        "https://overpass-api.de/api/interpreter",
        data=urllib.parse.urlencode({
            "data": query
        }).encode(),
        headers={
            "User-Agent": "NativeMapsResearch/1.0"
        }
    )

    with urllib.request.urlopen(
        request, timeout=120
    ) as response:
        data = json.load(response)

    cache.write_text(json.dumps(data))

ways = []

for element in data["elements"]:
    points = [
        (p["lon"], p["lat"])
        for p in element.get("geometry", [])
    ]

    if len(points) >= 2:
        ways.append(points)

if not ways:
    raise SystemExit("No river geometry returned.")

print("River segments:", len(ways))

def km(a, b):
    lon1, lat1 = map(math.radians, a)
    lon2, lat2 = map(math.radians, b)

    h = (
        math.sin((lat2-lat1)/2)**2
        + math.cos(lat1)*math.cos(lat2)
        * math.sin((lon2-lon1)/2)**2
    )

    return 6371 * 2 * math.asin(
        min(1, math.sqrt(h))
    )

def endpoint(p):
    return tuple(round(v, 6) for v in p)

chains = []

while ways:
    chain = ways.pop()
    changed = True

    while changed:
        changed = False

        for i, w in enumerate(ways):

            if endpoint(chain[-1]) == endpoint(w[0]):
                chain.extend(w[1:])

            elif endpoint(chain[-1]) == endpoint(w[-1]):
                chain.extend(w[-2::-1])

            elif endpoint(chain[0]) == endpoint(w[-1]):
                chain = w[:-1] + chain

            elif endpoint(chain[0]) == endpoint(w[0]):
                chain = w[:0:-1] + chain

            else:
                continue

            ways.pop(i)
            changed = True
            break

    chains.append(chain)

labels = []
total_km = 0

for chain in chains:

    cumulative = [0.0]

    for a, b in zip(chain, chain[1:]):
        cumulative.append(
            cumulative[-1] + km(a, b)
        )

    length = cumulative[-1]
    total_km += length

    if length < 1:
        continue

    def point_at(distance):
        distance = max(0, min(length, distance))

        for i in range(1, len(chain)):
            if cumulative[i] >= distance:
                span = cumulative[i] - cumulative[i-1]
                t = (
                    (distance-cumulative[i-1])/span
                    if span else 0
                )

                a, b = chain[i-1], chain[i]

                return (
                    a[0] + t*(b[0]-a[0]),
                    a[1] + t*(b[1]-a[1])
                )

        return chain[-1]

    count = max(1, round(length / SPACING_KM))

    for j in range(count):
        distance = length * (j+0.5) / count

        lon, lat = point_at(distance)
        a = point_at(distance-0.25)
        b = point_at(distance+0.25)

        dx = (
            (b[0]-a[0])
            * math.cos(math.radians(lat))
        )
        dy = -(b[1]-a[1])

        angle = math.degrees(math.atan2(dy, dx))

        while angle > 90:
            angle -= 180

        while angle < -90:
            angle += 180

        if any(
            km((lon, lat), (r["lon"], r["lat"])) < 2.5
            for r in labels
        ):
            continue

        labels.append({
            "name": NAME,
            "kind": "water",
            "lat": round(lat, 7),
            "lon": round(lon, 7),
            "angle": round(angle, 1),
            "notes": (
                "Shankhassick is the documented Indigenous name "
                "of the Oyster River, flowing through Durham, "
                "New Hampshire, into the Great Bay estuary. "
                "Etymology not yet established.\\n\\n"
                "Source: New Hampshire Department of "
                "Environmental Services. The Oyster River (2024). "
                "https://www.des.nh.gov/sites/g/files/ehbemt341/files/documents/2020-01/rl-27.pdf\\n\\n"
                "Source: Oyster River Management Plan (2014). "
                "https://www.des.nh.gov/sites/g/files/ehbemt341/files/documents/oyster-river-mgmt-plan-2014.pdf\\n\\n"
                "River geometry: OpenStreetMap contributors."

            )
        })

print("Retrieved centerline length:", round(total_km, 1), "km")
print("Connected sections:", len(chains))

if not 18 <= total_km <= 40:
    raise SystemExit(
        "STOP: River geometry length unexpected. "
        "Inspect the downloaded geometry before importing."
    )

if len(labels) < 4:
    raise SystemExit("STOP: Too few generated labels.")

doc = {
    "source": "shankhassick-river",
    "added": "2026-12-18",
    "coordinateMode": "geographic",
    "labels": labels
}

p = Path("data/labels/shankhassick-river.json")

p.write_text(
    json.dumps(doc, ensure_ascii=False, indent=2)
    + "\n"
)

for r in labels:
    print(
        r["name"],
        r["lat"],
        r["lon"],
        "rotation:", r["angle"]
    )

print("GENERATED:", len(labels), "river labels.")

import json
import math
import re
import sqlite3
import unicodedata
from pathlib import Path
from collections import defaultdict, Counter

ROOT = Path(".cache/geonames-greece")

def fold(s):
    return "".join(
        ch for ch in unicodedata.normalize("NFD", s.casefold())
        if ch.isalnum()
    )

def distance(lat1, lon1, lat2, lon2):
    return math.hypot(
        (lat2-lat1)*110.54,
        (lon2-lon1)*111.32 *
        math.cos(math.radians((lat1+lat2)/2))
    )

places = {}
index = defaultdict(set)

def add_alias(gid, name):
    key = fold(name)
    if key:
        index[key].add(gid)

# Load actual populated places, not administrative regions.
with (ROOT / "GR.txt").open(encoding="utf-8") as f:
    for line in f:
        a = line.rstrip("\n").split("\t")

        if len(a) < 19 or a[6] != "P":
            continue

        if a[7] in {"PPLQ","PPLH","PPLW","PPLS","PPLCH"}:
            continue

        gid = a[0]

        places[gid] = {
            "name": a[1],
            "lat": float(a[4]),
            "lon": float(a[5]),
            "population": int(a[14] or 0),
            "feature": a[7]
        }

        for name in [a[1],a[2]]+a[3].split(","):
            add_alias(gid,name)

# Incorporate language-tagged Greek and English aliases.
with (ROOT / "alternatenames/GR.txt").open(encoding="utf-8") as f:
    for line in f:
        a = line.rstrip("\n").split("\t")

        if len(a) < 4 or a[1] not in places:
            continue

        if a[2] in {"el","en"}:
            add_alias(a[1],a[3])

print("Gazetteer settlements:",len(places))

db = sqlite3.connect("data/places.sqlite")

rows = db.execute("""
    SELECT name,kind,lat,lon,source,src_x,src_y
    FROM places
    WHERE source = 'afro-eurasia'
      AND kind IN ('city','town','neighborhood')
      AND lat BETWEEN 34.5 AND 42
      AND lon BETWEEN 19 AND 30
""").fetchall()

db.close()

report = []
unmatched = []
ambiguous = []

for name,kind,lat,lon,source,px,py in rows:

    # Extract whole linguistic variants and Greek-script
    # sequences without changing the stored label.
    variants = set(name.splitlines())
    variants.add(name)

    for pattern in [
        r"[\u0370-\u03ff\u1f00-\u1fff]+"
        r"(?: +[\u0370-\u03ff\u1f00-\u1fff]+)*",
        r"[A-Za-zÀ-ž]+(?:[ '-][A-Za-zÀ-ž]+)*"
    ]:
        variants.update(re.findall(pattern,name))

    scores = defaultdict(set)

    for variant in variants:
        key = fold(variant)

        if len(key) < 3:
            continue

        for gid in index.get(key,[]):
            scores[gid].add(key)

    candidates = []

    for gid,matched in scores.items():
        g = places[gid]

        km = distance(lat,lon,g["lat"],g["lon"])

        if km <= 60:
            candidates.append({
                "geonames":gid,
                "gazetteerName":g["name"],
                "lat":g["lat"],
                "lon":g["lon"],
                "km":round(km,2),
                "matchedAliases":sorted(matched)
            })

    candidates.sort(
        key=lambda g: (
            -len(g["matchedAliases"]),
            g["km"]
        )
    )

    base = {
        "name":name,
        "kind":kind,
        "oldLat":lat,
        "oldLon":lon,
        "px":px,
        "py":py,
        "source":source
    }

    if not candidates:
        unmatched.append(base)
        continue

    best = candidates[0]

    if len(candidates) > 1:
        ambiguous.append({
            **base,
            "candidates":candidates[:5]
        })
        continue

    report.append({**base,**best})

report.sort(key=lambda r:-r["km"])

output = {
    "matches":report,
    "ambiguous":ambiguous,
    "unmatched":unmatched
}

(ROOT / "reconciliation.json").write_text(
    json.dumps(output,ensure_ascii=False,indent=2)+"\n"
)

print("\n=== RECONCILIATION RESULTS ===")
print("Examined:",len(rows))
print("Unique candidate matches:",len(report))
print("Ambiguous:",len(ambiguous))
print("Unmatched:",len(unmatched))

print("\n=== DISPLACEMENT DISTRIBUTION ===")

for low,high in [(0,1),(1,3),(3,5),(5,10),(10,20),(20,61)]:
    count = sum(low <= r["km"] < high for r in report)
    print(f"{low:2}-{high:2} km:",count)

print("\n=== LARGEST DISPLACEMENTS ===")

for r in report[:50]:
    name = r["name"].replace("\n"," / ")
    print(f'{r["km"]:6.2f} km | {name} -> {r["gazetteerName"]}')

print("\n=== AMBIGUOUS MATCHES ===")

for r in ambiguous[:25]:
    print(r["name"].replace("\n"," / "))
    for g in r["candidates"]:
        print("   ",g["gazetteerName"],g["km"],"km")

print("\n=== UNMATCHED LABELS ===")

for r in unmatched[:30]:
    print(r["name"].replace("\n"," / "))

print("\nReport saved:",ROOT / "reconciliation.json")
print("Atlas database unchanged.")

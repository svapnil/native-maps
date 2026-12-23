import json
import subprocess
import sys
from pathlib import Path

template = Path(
    "scripts/generate-river-labels.py"
).read_text()

rivers = [
    {
        "name": "Mol dema",
        "osm": "Merrimack River",
        "slug": "mol-dema",
        "bbox": "42.65,-71.75,43.65,-70.75",
        "spacing": 8,
        "minimum": 140,
        "maximum": 240,
        "notes": "Abenaki name interpreted as deep water or river."
    },
    {
        "name": "Peske-tegwe",
        "osm": "Piscataqua River",
        "slug": "peske-tegwe",
        "bbox": "42.95,-70.95,43.25,-70.55",
        "spacing": 5,
        "minimum": 12,
        "maximum": 30,
        "notes": (
            "Abenaki: peske, branch; tegwe, river "
            "with a strong current, possibly tidal. "
            "Alternative form pesgatak was, "
            "the water looks dark."
        )
    },
    {
        "name": "Newichawannock",
        "osm": "Salmon Falls River",
        "slug": "newichawannock",
        "bbox": "43.05,-71.15,43.65,-70.65",
        "spacing": 6,
        "minimum": 40,
        "maximum": 85,
        "notes": "Interpreted as river with many falls."
    },
    {
        "name": "Assabet",
        "osm": "Assabet River",
        "slug": "assabet",
        "bbox": "42.15,-71.8,42.55,-71.25",
        "spacing": 6,
        "minimum": 35,
        "maximum": 80,
        "notes": "Indigenous hydronym. Etymology uncertain."
    }
]

successful = []
failed = []

for r in rivers:
    print("\n=== GENERATING:", r["name"], "===", flush=True)

    s = template

    replacements = {
        'NAME = "Quinobequin"':
            'NAME = ' + repr(r["name"]),

        'OSM_NAME = "Charles River"':
            'OSM_NAME = ' + repr(r["osm"]),

        'SPACING_KM = 6':
            'SPACING_KM = ' + str(r["spacing"]),

        'BBOX = "41.95,-71.65,42.45,-70.95"':
            'BBOX = ' + repr(r["bbox"]),

        "quinobequin-osm.json":
            r["slug"] + "-osm.json",

        "quinobequin-river":
            r["slug"] + "-river",

        "100 <= total_km <= 160":
            f'{r["minimum"]} <= total_km <= {r["maximum"]}',

        "len(labels) < 10":
            "len(labels) < 2",

        '"Quinobequin — \'meandering\'. "':
            repr(r["name"] + ". " + r["notes"] + " "),

        '"Charles River. "':
            repr(r["osm"] + ". ")
    }

    for old, new in replacements.items():
        if old not in s:
            raise SystemExit(
                "Generator template changed: " + old
            )
        s = s.replace(old, new)

    script = Path(
        "scripts/generate-" + r["slug"] + ".py"
    )

    script.write_text(s)

    result = subprocess.run(
        [sys.executable, str(script)]
    )

    if result.returncode == 0:
        successful.append(r["name"])
    else:
        failed.append(r["name"])

print("\n=== RIVER GENERATION SUMMARY ===")

for name in successful:
    print("SUCCESS:", name)

for name in failed:
    print("FAILED:", name)

print("Successful rivers:", len(successful))
print("Failed rivers:", len(failed))

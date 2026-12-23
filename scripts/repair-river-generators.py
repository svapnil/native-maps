import json
import re
import sys
import subprocess
import shutil
from pathlib import Path

rivers = [
    (
        "Panuwapskewtoq",
        "panuwapskewtoq",
        "Penobscot River",
        "44.40,-69.15,45.70,-68.20",
        90, 220
    ),
    (
        "Newichawannock",
        "newichawannock",
        "Salmon[- ]Falls( River)?",
        "43.05,-71.15,43.75,-70.65",
        40, 85
    ),
    (
        "Assabet",
        "assabet",
        "Assabet( River)?",
        "42.15,-71.85,42.55,-71.20",
        35, 80
    )
]

success = []
failed = []

for name, slug, pattern, bbox, minimum, maximum in rivers:

    print("\n=== REPAIRING:", name, "===", flush=True)

    output = Path(f"data/labels/{slug}-river.json")
    script = Path(f"scripts/generate-{slug}.py")
    cache = Path(f"research/cache/{slug}-osm.json")

    if output.exists():
        d = json.loads(output.read_text())
        if d.get("labels"):
            print("EXISTS:", name)
            success.append(name)
            continue

    if not script.exists():
        print("Missing generator:", script)
        failed.append(name)
        continue

    original = script.read_text()

    backup = Path(f"/tmp/generate-{slug}-original.py")
    backup.write_text(original)

    original = re.sub(
        r"\d+ <= total_km <= \d+",
        f"{minimum} <= total_km <= {maximum}",
        original
    )

    queries = [
        (
            "waterway relation",
            f"""
[out:json][timeout:90];
relation["type"="waterway"]["name"~"^{pattern}$",i]({bbox});
way(r)["waterway"~"^(river|stream)$"];
out geom;
"""
        ),
        (
            "flexible way matching",
            f"""
[out:json][timeout:90];
way["waterway"~"^(river|stream)$"]["name"~"^{pattern}$",i]({bbox});
out geom;
"""
        ),
        (
            "relation and named ways",
            f"""
[out:json][timeout:90];
relation["type"="waterway"]["name"~"^{pattern}$",i]({bbox});
way(r)["waterway"~"^(river|stream)$"]->.members;
(
  .members;
  way["waterway"~"^(river|stream)$"]["name"~"^{pattern}$",i]({bbox});
);
out geom;
"""
        )
    ]

    worked = False

    for method, query in queries:

        print("Trying:", method, flush=True)

        cache.unlink(missing_ok=True)

        s, count = re.subn(
            r'query = f?""".*?"""',
            lambda m: "query = " + repr(query),
            original,
            count=1,
            flags=re.S
        )

        if count != 1:
            print("Unexpected generator structure.")
            break

        script.write_text(s)

        result = subprocess.run(
            [sys.executable, str(script)]
        )

        if result.returncode == 0 and output.exists():
            d = json.loads(output.read_text())

            if d.get("labels"):
                print(
                    "SUCCESS:", name,
                    len(d["labels"]), "labels",
                    flush=True
                )
                success.append(name)
                worked = True
                break

        cache.unlink(missing_ok=True)

    if not worked:
        shutil.copy2(backup, script)
        failed.append(name)

print("\n=== RESULTS ===")

for name in success:
    print("SUCCESS:", name)

for name in failed:
    print("FAILED:", name)

if not success:
    sys.exit("No additional rivers generated.")

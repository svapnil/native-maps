import argparse
import json
import shutil
from pathlib import Path
from collections import Counter
from datetime import datetime, timezone

parser = argparse.ArgumentParser()
parser.add_argument("--source", required=True)
parser.add_argument("--report", required=True)
parser.add_argument("--max-km", type=float, default=3)
parser.add_argument("--min-km", type=float, default=0.5)
parser.add_argument("--approve", nargs="*", default=[])
parser.add_argument("--apply", action="store_true")
args = parser.parse_args()

p = Path(f"data/sources/{args.source}.json")
c = json.loads(p.read_text())

labels = json.loads(
    Path(f"data/labels/{args.source}.json").read_text()
)["labels"]

report = json.loads(Path(args.report).read_text())

def norm(s):
    return " ".join(s.casefold().split())

approved = {norm(n) for n in args.approve}

extra = c.setdefault("extraLabels",[])
exclude = c.setdefault("exclude",[])

counts = Counter(l["name"] for l in labels)
targets = Counter(
    r["id"] for r in report["matches"]
)

changed = 0
review = []

for r in report["matches"]:
    name = r["name"]

    if r["km"] < args.min_km:
        continue

    if r["km"] > args.max_km and norm(name) not in approved:
        review.append((name,"large displacement"))
        continue

    if targets[r["id"]] > 1:
        review.append((name,"shared gazetteer target"))
        continue

    found = [
        l for l in labels
        if l["name"] == name
        and l.get("px") == r["px"]
        and l.get("py") == r["py"]
    ]

    if len(found) != 1 or counts[name] != 1:
        review.append((name,"non-unique source record"))
        continue

    old = found[0]

    if old.get("anchor") in {
        "manual-geographic","gazetteer-reconciled"
    }:
        continue

    matches = [
        l for l in extra
        if l["name"] == name
        and l.get("px") == r["px"]
        and l.get("py") == r["py"]
    ]

    if len(matches)>1:
        review.append((name,"duplicate override"))
        continue

    if matches:
        entry = matches[0]
    else:
        names = {name}
        names.update(
            part["name"] for part in old.get("parts",[])
        )

        shared = any(
            l is not old and (
                l["name"] in names or
                any(part["name"] in names
                    for part in l.get("parts",[]))
            )
            for l in labels
        )

        if shared:
            review.append((name,"shared layer name"))
            continue

        entry = dict(old)

        for n in names:
            if n not in exclude:
                exclude.append(n)

        extra.append(entry)

    entry["lat"] = r["lat"]
    entry["lon"] = r["lon"]
    entry["anchor"] = "gazetteer-reconciled"
    entry["geonames"] = r["id"]
    entry["previousCoordinates"] = {
        "lat":r["oldLat"],
        "lon":r["oldLon"]
    }

    entry["notes"] = (
        entry.get("notes","") +
        f" GeoNames {r['id']} (CC BY 4.0); "
        f"coordinate correction {r['km']} km."
    ).strip()

    changed += 1
    print(
        f'{r["km"]:6.2f} km | '
        f'{name.replace(chr(10)," / ")}'
        f' -> {r["gazetteerName"]}'
    )

print("\nCorrections prepared:",changed)

print("\n=== NEEDS REVIEW ===")
for name,reason in review:
    print(name.replace("\n"," / "),":",reason)

if args.apply:
    stamp = datetime.now(timezone.utc).strftime(
        "%Y%m%d-%H%M%S"
    )
    backup = Path(
        f".cache/reconciliation-backups/"
        f"{args.source}-{stamp}.json"
    )
    backup.parent.mkdir(parents=True,exist_ok=True)
    shutil.copy2(p,backup)

    p.write_text(
        json.dumps(c,ensure_ascii=False,indent=2)+"\n"
    )
    print("\nApplied. Backup:",backup)
else:
    print("\nDRY RUN: no files modified.")

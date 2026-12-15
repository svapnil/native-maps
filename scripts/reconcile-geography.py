import argparse
import json
import math
import re
import sqlite3
import unicodedata
from pathlib import Path
from collections import defaultdict

parser = argparse.ArgumentParser()
parser.add_argument("--source", required=True)
parser.add_argument("--countries", nargs="+", required=True)
parser.add_argument("--bbox", nargs=4, type=float, required=True,
                    metavar=("SOUTH","WEST","NORTH","EAST"))
parser.add_argument("--radius", type=float, default=40)
parser.add_argument("--output", required=True)
args = parser.parse_args()

def fold(s):
    return "".join(
        ch for ch in unicodedata.normalize("NFD",s.casefold())
        if ch.isalnum()
    )

def distance(a,b,c,d):
    return math.hypot(
        (c-a)*110.54,
        (d-b)*111.32*math.cos(math.radians((a+c)/2))
    )

places = {}
index = defaultdict(set)

for cc in args.countries:
    path = Path(f".cache/geonames/{cc}/{cc}.txt")

    if not path.exists():
        raise SystemExit(f"Missing gazetteer: {path}")

    count = 0

    with path.open(encoding="utf-8") as f:
        for line in f:
            a = line.rstrip("\n").split("\t")

            if len(a)<19 or a[6]!="P":
                continue

            if a[7] in {"PPLQ","PPLH","PPLW","PPLS","PPLCH"}:
                continue

            gid = a[0]

            places[gid] = {
                "id":gid,
                "name":a[1],
                "country":cc,
                "lat":float(a[4]),
                "lon":float(a[5]),
                "population":int(a[14] or 0),
                "feature":a[7]
            }

            for alias in [a[1],a[2]]+a[3].split(","):
                k = fold(alias)
                if k:
                    index[k].add(gid)

            count += 1

    print(cc,"gazetteer settlements:",count)

def variants(name):
    result = {name,*name.splitlines()}

    # Recognize script runs without splitting multiword names.
    for pattern in [
        r"[A-Za-zÀ-ž]+(?:[ '\-][A-Za-zÀ-ž]+)*",
        r"[\u0400-\u052f]+(?:[ -][\u0400-\u052f]+)*",
        r"[\u0370-\u03ff\u1f00-\u1fff]+"
        r"(?: +[\u0370-\u03ff\u1f00-\u1fff]+)*"
    ]:
        result.update(re.findall(pattern,name))

    return {fold(v) for v in result if len(fold(v))>=2}

south,west,north,east = args.bbox

db = sqlite3.connect("data/places.sqlite")

rows = db.execute("""
    SELECT name,kind,lat,lon,source,src_x,src_y
    FROM places
    WHERE source=?
      AND kind IN ('city','town','neighborhood')
      AND lat BETWEEN ? AND ?
      AND lon BETWEEN ? AND ?
""",(args.source,south,north,west,east)).fetchall()

db.close()

report = {
    "matches":[],
    "ambiguous":[],
    "unmatched":[],
    "suspicious":[]
}

for name,kind,lat,lon,source,px,py in rows:

    base = {
        "name":name,
        "kind":kind,
        "oldLat":lat,
        "oldLon":lon,
        "source":source,
        "px":px,
        "py":py
    }

    # Flag possible fragments, never delete automatically.
    if re.fullmatch(r"[a-z]{1,3}",name.strip()):
        report["suspicious"].append(base)

    hits = defaultdict(set)

    for v in variants(name):
        for gid in index.get(v,[]):
            hits[gid].add(v)

    candidates = []

    for gid,aliases in hits.items():
        g = places[gid]
        km = distance(lat,lon,g["lat"],g["lon"])

        if km <= args.radius:
            candidates.append({
                **g,
                "km":round(km,2),
                "aliases":sorted(aliases)
            })

    candidates.sort(key=lambda g:(
        -len(g["aliases"]),g["km"]
    ))

    if not candidates:
        report["unmatched"].append(base)

    elif len(candidates)==1:
        report["matches"].append({
            **base,**candidates[0],
            "name":name,
            "gazetteerName":candidates[0]["name"]
        })

    else:
        report["ambiguous"].append({
            **base,
            "candidates":candidates[:8]
        })

report["matches"].sort(key=lambda r:-r["km"])

out = Path(args.output)
out.parent.mkdir(parents=True,exist_ok=True)
out.write_text(json.dumps(
    report,ensure_ascii=False,indent=2
)+"\n")

print("\n=== AUDIT RESULTS ===")
print("Examined:",len(rows))

for k,v in report.items():
    print(k,len(v))

print("\n=== DISPLACEMENTS ===")

for lo,hi in [(0,1),(1,3),(3,5),(5,10),(10,20),(20,1000)]:
    print(
        f"{lo}-{hi} km:",
        sum(lo<=r["km"]<hi for r in report["matches"])
    )

print("\n=== LARGEST DISPLACEMENTS ===")

for r in report["matches"][:60]:
    n = r["name"].replace("\n"," / ")
    print(
        f'{r["km"]:6.2f} km | {n} -> '
        f'{r["gazetteerName"]} [{r["country"]}]'
    )

print("\n=== AMBIGUOUS ===")

for r in report["ambiguous"]:
    print(r["name"].replace("\n"," / "))
    for g in r["candidates"][:3]:
        print(
            f'    {g["name"]} [{g["country"]}] '
            f'{g["km"]} km'
        )

print("\n=== SUSPICIOUS FRAGMENTS ===")

for r in report["suspicious"]:
    print(r["name"],r["px"],r["py"])

print("\n=== UNMATCHED ===")

for r in report["unmatched"]:
    print(r["name"].replace("\n"," / "))

print("\nReport:",out)
print("No atlas data modified.")

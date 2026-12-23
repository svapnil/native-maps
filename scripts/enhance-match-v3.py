import json
import sqlite3
import hashlib
import unicodedata
import re
from pathlib import Path
from collections import defaultdict, Counter

def norm(s):
    return " ".join(
        unicodedata.normalize("NFC", s).split()
    )

def fold(s):
    return norm(s).casefold().translate(str.maketrans({
        "’": "'", "‘": "'", "ʼ": "'"
    }))

db = sqlite3.connect(
    "file:data/places.sqlite?mode=ro", uri=True
)
db.row_factory = sqlite3.Row
places = [dict(r) for r in db.execute("SELECT * FROM places")]
db.close()

index = defaultdict(set)
prefixes = defaultdict(list)

for i, place in enumerate(places):
    name = place.get("name", "")

    variants = set([name] + name.splitlines())

    for variant in variants:
        key = fold(variant)

        if len(key) >= 2:
            index[key].add((i, variant))

for key in index:
    prefixes[key[0]].append(key)

for keys in prefixes.values():
    keys.sort(key=len, reverse=True)

def find_name(bold):
    key = fold(bold)

    if key in index:
        return key, index[key], "exact"

    if not key:
        return None, set(), None

    for candidate in prefixes.get(key[0], []):
        if not key.startswith(candidate):
            continue

        remainder = key[len(candidate):]

        if not remainder:
            continue

        if remainder.startswith((
            " (", " –", " —", " -",
            " ‘", " “", " '", ' "',
            ":", ",", ";", "(", " [", "[", " /", " /["
        )):
            return candidate, index[candidate], "prefix"

    return None, set(), None

matches = defaultdict(list)
ambiguous = []
seen = set()
methods = Counter()

for path in sorted(Path("research/odt").iterdir()):
    if path.suffix.lower() not in (".odt", ".pdf"):
        continue

    stat = path.stat()

    fingerprint = hashlib.sha256(
        f"v1:{path.name}:{stat.st_size}:{stat.st_mtime_ns}".encode()
    ).hexdigest()

    cache = Path("research/cache") / (fingerprint + ".jsonl")

    if not cache.exists():
        continue

    count = 0
    unmatched_samples = []

    with cache.open(encoding="utf-8") as f:
        for line in f:
            r = json.loads(line)

            if r.get("is_heading"):
                continue

            text = fold(r["text"])

            for bold in r.get("bold", []):
                b = fold(bold)

                if not b or not text.startswith(b):
                    continue

                key, hits, method = find_name(bold)

                if not hits:
                    if len(unmatched_samples) < 3:
                        unmatched_samples.append(bold[:150])
                    continue

                ids = {i for i, name in hits}

                evidence = {
                    "document": r["document"],
                    "paragraph": r.get("paragraph"),
                    "page": r.get("page"),
                    "matched_name": key,
                    "text": r["text"],
                    "heading": r.get("heading", []),
                    "list_depth": r.get("list_depth", 0),
                    "match_method": method
                }

                if len(ids) != 1:
                    ambiguous.append({
                        "evidence": evidence,
                        "candidates": [
                            places[i] for i in sorted(ids)
                        ]
                    })
                    continue

                i = next(iter(ids))

                spellings = sorted({
                    name for pid, name in hits if pid == i
                })

                evidence["map_name_variants"] = spellings

                fingerprint = (
                    i, key, norm(r["text"])
                )

                if fingerprint in seen:
                    continue

                seen.add(fingerprint)
                matches[i].append(evidence)
                methods[method] += 1
                count += 1

    print(f"{count:5d} matches | {path.name}")

    if count == 0:
        for sample in unmatched_samples:
            print("  Unmatched bold text:", repr(sample))

output = [
    {
        "place": places[i],
        "research_candidates": evidence
    }
    for i, evidence in sorted(matches.items())
]

cache_dir = Path("research/cache")

(cache_dir / "matched-research-v3.json").write_text(
    json.dumps(output, ensure_ascii=False, indent=2)
)

(cache_dir / "ambiguous-research-v3.json").write_text(
    json.dumps(ambiguous, ensure_ascii=False, indent=2)
)

print("\n=== ENHANCE V3 ===")
print(f"Map records: {len(places):,}")
print(f"Matched map records: {len(matches):,}")
print(f"Unique research matches: {sum(methods.values()):,}")
print(f"Exact matches: {methods['exact']:,}")
print(f"Prefix matches: {methods['prefix']:,}")
print(f"Ambiguous matches: {len(ambiguous):,}")
print(f"Coverage: {100*len(matches)/max(1,len(places)):.1f}%")

print("\n=== TARGETED MATCHES ===")

for target in ["Šəwanháki", "Mparntwe", "Matzouka"]:
    print("\nPLACE:", target)

    for record in output:
        if fold(target) not in fold(record["place"]["name"]):
            continue

        for e in record["research_candidates"][:3]:
            print("MATCHED VARIANT:", e["map_name_variants"])
            print("NOTES:", e["text"][:350])

print("\nNo AI requests. Original data untouched.")

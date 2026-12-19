import json
import sqlite3
import hashlib
import unicodedata
from pathlib import Path
from collections import defaultdict

def normalize(s):
    return " ".join(
        unicodedata.normalize("NFC", s).split()
    )

# Read the actual live map database.
db = sqlite3.connect(
    "file:data/places.sqlite?mode=ro", uri=True
)
db.row_factory = sqlite3.Row

places = [dict(r) for r in db.execute("SELECT * FROM places")]
db.close()

index = defaultdict(set)

for i, place in enumerate(places):
    name = place.get("name", "")

    variants = [name] + name.splitlines()

    for variant in variants:
        key = normalize(variant)
        if key:
            index[key].add(i)

print(f"Map records: {len(places):,}")
print(f"Searchable name variants: {len(index):,}")

matches = defaultdict(list)
ambiguous = []
paragraphs = 0

# Read only the current cache for each document.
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

    with cache.open(encoding="utf-8") as f:
        for line in f:
            r = json.loads(line)
            paragraphs += 1

            if r.get("is_heading"):
                continue

            text = normalize(r["text"])

            # Prefer bold names at the beginning of entries.
            for bold in r.get("bold", []):
                key = normalize(bold)

                if not key or not text.startswith(key):
                    continue

                hits = index.get(key, set())

                if not hits:
                    continue

                evidence = {
                    "document": r["document"],
                    "paragraph": r.get("paragraph"),
                    "matched_name": bold,
                    "text": r["text"],
                    "heading": r.get("heading", []),
                    "list_depth": r.get("list_depth", 0)
                }

                if len(hits) == 1:
                    i = next(iter(hits))
                    matches[i].append(evidence)
                    count += 1
                else:
                    ambiguous.append({
                        "evidence": evidence,
                        "candidates": [
                            places[i] for i in sorted(hits)
                        ]
                    })

    print(f"MATCHED: {path.name} — {count:,} entries")

output = [
    {
        "place": places[i],
        "research_candidates": evidence
    }
    for i, evidence in sorted(matches.items())
]

cache_dir = Path("research/cache")

(cache_dir / "matched-research.json").write_text(
    json.dumps(output, ensure_ascii=False, indent=2)
)

(cache_dir / "ambiguous-research.json").write_text(
    json.dumps(ambiguous, ensure_ascii=False, indent=2)
)

print("\n=== ENHANCE: MATCHING SUMMARY ===")
print(f"Research paragraphs scanned: {paragraphs:,}")
print(f"Map records with candidate notes: {len(matches):,}")
print(f"Matched paragraphs: {sum(map(len, matches.values())):,}")
print(f"Ambiguous matches: {len(ambiguous):,}")
print(f"Candidate coverage: {100*len(matches)/max(1,len(places)):.1f}%")

print("\n=== SAMPLE MATCHES ===")

samples = sorted(
    output,
    key=lambda r: max(
        len(e["text"]) for e in r["research_candidates"]
    ),
    reverse=True
)

for r in samples[:12]:
    print("\nPLACE:", r["place"]["name"])
    for e in r["research_candidates"][:2]:
        print("DOCUMENT:", e["document"])
        print("NOTES:", e["text"][:600])

print("\n=== TARGETED MATCHES ===")

for target in ["Šəwanháki", "Mparntwe", "Matzouka"]:
    found = [
        r for r in output
        if target.casefold() in r["place"]["name"].casefold()
    ]

    print(f"\n{target}: {len(found)} candidate records")

    for r in found[:2]:
        for e in r["research_candidates"][:2]:
            print(e["text"][:600])

print("\nCandidate research saved privately in research/cache/")
print("No geographical database modifications.")
print("No AI requests made.")

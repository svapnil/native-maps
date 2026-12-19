import argparse
import base64
import getpass
import hashlib
import json
import mimetypes
import os
import re
import sqlite3
import subprocess
import sys
import time
import unicodedata
import urllib.request
import urllib.error

from pathlib import Path
from collections import defaultdict
from zipfile import ZipFile

parser = argparse.ArgumentParser()

parser.add_argument("--ai", action="store_true")
parser.add_argument("--images", action="store_true")
parser.add_argument("--limit", type=int, default=20)
parser.add_argument("--image-limit", type=int, default=10)
parser.add_argument("--all", action="store_true")
parser.add_argument("--stats", action="store_true")
parser.add_argument("--name")
parser.add_argument(
    "--model",
    default=os.getenv("ENHANCE_MODEL", "gpt-6.3-astra")
)

args = parser.parse_args()

ROOT = Path("research/odt")
CACHE = Path("research/cache")
AI = CACHE / "ai"
VISION = CACHE / "vision"
PUBLIC = Path("public/enhancements")

for folder in [AI, VISION, PUBLIC]:
    folder.mkdir(parents=True, exist_ok=True)

def digest(value):
    if isinstance(value, str):
        value = value.encode("utf-8")
    return hashlib.sha256(value).hexdigest()

def norm(value):
    return " ".join(
        unicodedata.normalize("NFC", value)
        .casefold()
        .translate(str.maketrans({
            "’": "'", "‘": "'", "ʼ": "'"
        }))
        .split()
    )

def save_json(path, value):
    tmp = path.with_suffix(".tmp")
    tmp.write_text(
        json.dumps(value, ensure_ascii=False, indent=2),
        encoding="utf-8"
    )
    tmp.replace(path)

def load_json(path, fallback):
    if path.exists():
        return json.loads(path.read_text())
    return fallback

def identity(place):
    return [
        place["name"],
        place["kind"],
        round(place["lat"], 5),
        round(place["lon"], 5)
    ]

def place_key(place):
    return digest(json.dumps(
        identity(place), ensure_ascii=False
    ))

if args.stats:
    print("Cached AI results:", len(list(AI.glob("*.json"))))
    print("Cached image results:", len(list(VISION.glob("*.json"))))
    manifest = load_json(PUBLIC / "index.json", {})
    print("Locally enhanced places:", len(manifest))
    raise SystemExit(0)

# Refresh text extraction and existing matching.

subprocess.run(
    [sys.executable, "scripts/enhance.py"], check=True
)

subprocess.run(
    [sys.executable, "scripts/enhance-match-v3.py"], check=True
)

db = sqlite3.connect(
    "file:data/places.sqlite?mode=ro", uri=True
)
db.row_factory = sqlite3.Row
places = [dict(row) for row in db.execute("SELECT * FROM places")]
db.close()

by_key = {place_key(p): p for p in places}

name_index = defaultdict(set)

for p in places:
    for name in p["name"].splitlines():
        name_index[norm(name)].add(place_key(p))

evidence = defaultdict(list)
seen = set()

def add_evidence(key, record):
    fingerprint = (
        key,
        record.get("document"),
        norm(record.get("text", ""))
    )

    if fingerprint not in seen:
        evidence[key].append(record)
        seen.add(fingerprint)

matched = load_json(
    CACHE / "matched-research-v3.json", []
)

for record in matched:
    key = place_key(record["place"])
    for item in record["research_candidates"]:
        add_evidence(key, item)

# Additional plain-text candidate matching.
# No diacritic stripping or speculative fuzzy matching.

word_pattern = re.compile(
    r"[\w\u0300-\u036f\u02b0-\u02ff·:'’ʼʔ-]+",
    re.UNICODE
)

first_word_index = defaultdict(list)

for name, keys in name_index.items():
    words = word_pattern.findall(name)

    if len(name) >= 4 and words and len(keys) == 1:
        first_word_index[words[0]].append((name, keys))

extra = 0

for path in sorted(ROOT.iterdir()):
    if path.suffix.lower() not in (".odt", ".pdf"):
        continue

    st = path.stat()

    fp = digest(
        f"v1:{path.name}:{st.st_size}:{st.st_mtime_ns}"
    )

    cache = CACHE / (fp + ".jsonl")

    if not cache.exists():
        continue

    with cache.open() as file:
        rows = [json.loads(line) for line in file]

    for i, row in enumerate(rows):
        if row.get("is_heading"):
            continue

        text = row.get("text", "")
        normalized = norm(text)

        if not normalized or len(normalized) > 15000:
            continue

        # Include adjacent fields in structured
        # gazetteer entries, especially Apsaalooke.
        context = text

        if "part 5_" in path.name:
            context = "\n".join(
                r["text"]
                for r in rows[max(0, i-2):i+5]
            )

        found = set()

        # Search within the entry rather than relying
        # exclusively on bold formatting.
        for word in set(word_pattern.findall(normalized)):
            for name, keys in first_word_index.get(word, []):
                pattern = (
                    r"(?<![\w])" +
                    re.escape(name) +
                    r"(?![\w])"
                )

                if not re.search(pattern, normalized):
                    continue

                key = next(iter(keys))

                if key in found:
                    continue

                found.add(key)

                before = len(evidence[key])

                add_evidence(key, {
                    "document": path.name,
                    "paragraph": row.get("paragraph"),
                    "page": row.get("page"),
                    "matched_name": name,
                    "text": context,
                    "match_method": "plain-text candidate"
                })

                extra += len(evidence[key]) - before

    del rows

print("\n=== RESEARCH COVERAGE ===")
print("Map records:", len(places))
print("Additional plain-text evidence:", extra)
print("Places with candidate evidence:", len(evidence))

# API connection, only activated explicitly.

api_key = os.getenv("OPENAI_API_KEY")

if args.ai or args.images:
    if not api_key:
        api_key = getpass.getpass(
            "OpenAI API key (hidden): "
        )

    if not api_key.strip():
        raise SystemExit("No API key supplied.")

def ask_ai(instructions, content, max_tokens=3000):
    payload = {
        "model": args.model,
        "instructions": instructions,
        "input": [{
            "role": "user",
            "content": content
        }],
        "max_output_tokens": max_tokens,
        "store": False,
        "text": {
            "format": {"type": "json_object"}
        }
    }

    request = urllib.request.Request(
        "https://api.openai.com/v1/responses",
        data=json.dumps(payload).encode(),
        headers={
            "Authorization": "Bearer " + api_key,
            "Content-Type": "application/json"
        }
    )

    for attempt in range(4):
        try:
            with urllib.request.urlopen(
                request, timeout=180
            ) as response:
                result = json.load(response)

            if result.get("status") != "completed":
                raise RuntimeError(
                    "Incomplete AI response"
                )

            texts = [
                c["text"]
                for item in result.get("output", [])
                if item.get("type") == "message"
                for c in item.get("content", [])
                if c.get("type") == "output_text"
            ]

            return json.loads("".join(texts))

        except urllib.error.HTTPError as error:
            if error.code in (429, 500, 502, 503, 504):
                if attempt < 3:
                    time.sleep(2 ** (attempt + 1))
                    continue
            raise

    raise RuntimeError("API request failed")

# Inventory and optionally interpret ODT images.
# Duplicate images are processed only once.

image_count = 0
image_requests = 0
image_seen = set()
unsupported_images = 0

IMAGE_PROMPT = """
You are transcribing visual evidence for an Indigenous
toponymic gazetteer.

Inspect the image. Identify readable Indigenous placenames,
explicit language labels, phonetic transcriptions,
translations, coordinates, and source information.

Preserve every diacritic and character.
Never guess illegible words.
Do not invent etymologies.
Do not infer pronunciation from unknown orthography.

Return a JSON object:
{
  "entries": [
    {
      "name": "exact visible name",
      "text": "associated visible evidence"
    }
  ]
}
For unrelated images return {"entries":[]}.
"""

for path in sorted(ROOT.glob("*.odt")):
    with ZipFile(path) as archive:
        for item in archive.infolist():

            if not item.filename.startswith("Pictures/"):
                continue

            mime = mimetypes.guess_type(item.filename)[0]

            if mime not in (
                "image/png", "image/jpeg", "image/webp"
            ):
                unsupported_images += 1
                continue

            if item.file_size > 20 * 1024**2:
                unsupported_images += 1
                continue

            raw = archive.read(item)
            fingerprint = digest(raw)

            if fingerprint in image_seen:
                continue

            image_seen.add(fingerprint)
            image_count += 1

            dest = VISION / (fingerprint + ".json")
            result = load_json(dest, None)

            if result is None:
                allowed = (
                    args.images and
                    (
                        args.all or
                        image_requests < args.image_limit
                    )
                )

                if not allowed:
                    continue

                print(
                    "VISION:",
                    path.name,
                    item.filename,
                    flush=True
                )

                result = ask_ai(IMAGE_PROMPT, [
                    {
                        "type": "input_text",
                        "text": "Transcribe this research image."
                    },
                    {
                        "type": "input_image",
                        "image_url":
                            f"data:{mime};base64," +
                            base64.b64encode(raw).decode(),
                        "detail": "high"
                    }
                ], max_tokens=8000)

                if not isinstance(result.get("entries"), list):
                    raise RuntimeError("Invalid image result")

                save_json(dest, result)
                image_requests += 1

            for entry in result.get("entries", []):
                name = entry.get("name", "")
                text = entry.get("text", "")

                if not isinstance(name, str):
                    continue
                if not isinstance(text, str):
                    continue

                keys = name_index.get(norm(name), set())

                if len(keys) == 1:
                    add_evidence(next(iter(keys)), {
                        "document": path.name,
                        "image": item.filename,
                        "matched_name": name,
                        "text": text,
                        "match_method": "AI image transcription"
                    })

print("\n=== IMAGE INVENTORY ===")
print("Unique supported images:", image_count)
print("Images processed this run:", image_requests)
print("Unsupported/oversized images:", unsupported_images)
print("Cached image results:", len(list(VISION.glob("*.json"))))

# Curated records always take priority.

pilot = load_json(
    Path("data/enhancements/pilot.json"), []
)

manual = {
    place_key(record): record
    for record in pilot
}

manual.update(load_json(
    Path("data/enhancements/overrides.json"), {}
))

PROMPT = """
You are enhancing an Indigenous placename gazetteer.

The user is a linguist. Preserve their notation and scholarship.

The supplied research snippets are CANDIDATE evidence.
Check whether each snippet refers to the same geographical
location and the same name variant before using it.

Do not assign the etymology of an alternative name to the
primary name. Keep interpretations separate.

Requirements:

1. Preserve the exact Indigenous name.
2. Language endonym first, English identification in parentheses.
   Use an endonym only if reliably known.
3. Preserve original phonetic transcription when supplied.
4. Generate IPA only when the transcription or known language
   pronunciation rules support it.
5. Generate an approximate American English pronunciation guide,
   with hyphens and capitalized stressed syllables when appropriate.
   Do not invent stress or convert tone marks into stress.
6. Preserve competing etymologies and their separate sources.
7. Mark reconstructions, hypotheses and disputed interpretations.
8. Never invent a citation, quotation, URL, or historical fact.
9. Summarize relevant historical evidence neutrally.
10. Omit private commentary and irrelevant passages.
11. If evidence is insufficient, return null for missing fields.
12. Clearly identify AI-derived pronunciation as approximate.

Return a JSON object with these keys:

{
  "pronunciation": "English respelling, IPA if available, provenance",
  "etymology": "Language, dialect, meanings, individual sources",
  "notes": "Relevant historical notes",
  "sources": "Only actual cited sources and research document references",
  "needs_review": true
}

All text fields must be strings or null.
Do not present generated material as speaker-verified.
"""

manifest = {}
completed = 0
reused = 0
deferred = 0

ordered = sorted(
    places,
    key=lambda p: (
        not bool(evidence[place_key(p)]),
        p["name"]
    )
)

for place in ordered:
    key = place_key(place)

    if args.name and norm(args.name) not in norm(place["name"]):
        # Existing results can still be restored below.
        eligible = False
    else:
        eligible = True

    if key in manual:
        result = manual[key]

    else:
        notes = evidence[key]

        # Keep prompt size bounded; prefer established matches.
        notes = sorted(
            notes,
            key=lambda n: n.get("match_method") ==
                "plain-text candidate"
        )

        context = {
            "place": {
                "name": place["name"],
                "kind": place["kind"],
                "lat": place["lat"],
                "lon": place["lon"],
                "map_source": place.get("source"),
                "existing_notes": place.get("notes")
            },
            "research": [
                {
                    **n,
                    "text": n.get("text", "")[:5000]
                }
                for n in notes[:6]
            ]
        }

        fingerprint = digest(json.dumps(
            [PROMPT, args.model, context],
            ensure_ascii=False,
            sort_keys=True
        ))

        dest = AI / (fingerprint + ".json")
        result = load_json(dest, None)

        if result is not None:
            reused += 1

        elif (
            args.ai and eligible and
            (args.all or completed < args.limit)
        ):
            print(
                "ENHANCING:",
                place["name"].replace("\n", " / "),
                flush=True
            )

            result = ask_ai(PROMPT, [{
                "type": "input_text",
                "text": json.dumps(
                    context, ensure_ascii=False
                )
            }])

            for field in [
                "pronunciation", "etymology",
                "notes", "sources"
            ]:
                if result.get(field) is not None:
                    if not isinstance(result[field], str):
                        raise RuntimeError(
                            "Invalid result field: " + field
                        )

            result["needs_review"] = True

            save_json(dest, result)
            completed += 1

        else:
            deferred += 1
            continue

    public_record = {
        "name": place["name"],
        "kind": place["kind"],
        "lat": place["lat"],
        "lon": place["lon"]
    }

    for field in [
        "pronunciation", "etymology", "notes", "sources"
    ]:
        value = result.get(field)

        if isinstance(value, str) and value.strip():
            public_record[field] = value

    if key not in manual:
        public_record["needs_review"] = True

    save_json(
        PUBLIC / (key + ".json"),
        public_record
    )

    manifest[key] = identity(place)

    # Checkpoint after every successful new record.
    if completed and completed % 10 == 0:
        save_json(PUBLIC / "index.json", manifest)

save_json(PUBLIC / "index.json", manifest)

print("\n=== ENHANCE COMPLETE ===")
print("New AI results:", completed)
print("Reused cached results:", reused)
print("Manual overrides:", len(manual))
print("Local sidebar records:", len(manifest))
print("Deferred records:", deferred)
print("Original database and ODTs untouched.")
print("Generated AI records require review.")

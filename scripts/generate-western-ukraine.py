import json
import re
from pathlib import Path
from collections import Counter, defaultdict
from datetime import datetime, timezone

SLUG = "western-ukraine-gazetteer"
root = Path(".cache") / SLUG

# GeoNames administrative divisions.
western = {
    "Volyn", "Lviv", "Rivne", "Ternopil",
    "Ivano-Frankivsk", "Zakarpattia",
    "Chernivtsi", "Khmelnytskyi"
}

# Broad bounding boxes are deliberately avoided.
# Select actual administrative codes instead.
patterns = {
    "Volyn": r"volyn",
    "Lviv": r"l.viv|lvov",
    "Rivne": r"rivn|rovn",
    "Ternopil": r"ternop|tarnop",
    "Ivano-Frankivsk": r"ivano.frank",
    "Zakarpattia": r"zakarp|transcarpath",
    "Chernivtsi": r"cherniv|chernov",
    "Khmelnytskyi": r"khmel"
}

codes = {}

for line in (root / "admin1CodesASCII.txt").read_text().splitlines():
    f = line.split("\t")
    if not f[0].startswith("UA."):
        continue

    text = " ".join(f[1:3]).lower()

    for oblast, pattern in patterns.items():
        if re.search(pattern, text):
            codes[f[0].split(".")[1]] = oblast

codes["15"] = "Lviv"

for line in (root / "admin1CodesASCII.txt").read_text().splitlines():
    f = line.split("\t")
    if not f[0].startswith("UA."):
        continue
    text = " ".join(f[1:3]).lower()
    if re.search(r"zhytom|zhitom", text):
        codes[f[0].split(".")[1]] = "Zhytomyr"
    elif re.search(r"vinnyt|vinnit", text):
        codes[f[0].split(".")[1]] = "Vinnytsia"


if len(set(codes.values())) != 10:
    raise SystemExit(
        f"Could not identify all ten oblasts: {codes}"
    )

print("Western oblasts:", codes)

# Read language-tagged alternate names.
alternates = defaultdict(lambda: defaultdict(list))

files = list((root / "alternatenames").rglob("*.txt"))
files = [p for p in files if "readme" not in p.name.lower()]

if not files:
    raise SystemExit("Alternate-name file not found.")

for file in files:
    with file.open(encoding="utf-8") as f:
        for line in f:
            a = line.rstrip("\n").split("\t")
            if len(a) < 4 or a[2] not in ("uk", "yi"):
                continue

            alternates[a[1]][a[2]].append({
                "name": a[3],
                "preferred": len(a) > 4 and a[4] == "1",
                "historic": len(a) > 7 and a[7] == "1"
            })

alphabet = {
    "а":"a", "б":"b", "в":"v", "г":"h",
    "ґ":"g", "д":"d", "е":"e", "є":"ye",
    "ж":"zh", "з":"z", "и":"y", "і":"i",
    "ї":"yi", "й":"i", "к":"k", "л":"l",
    "м":"m", "н":"n", "о":"o", "п":"p",
    "р":"r", "с":"s", "т":"t", "у":"u",
    "ф":"f", "х":"kh", "ц":"ts", "ч":"ch",
    "ш":"sh", "щ":"shch", "ь":"'",
    "ю":"yu", "я":"ya"
}

def romanize(name):
    result = []
    for i, ch in enumerate(name):
        low = ch.lower()
        prev = name[i-1].lower() if i else ""
        value = alphabet.get(low, ch)

        if low == "й" and (not prev or prev in " -"):
            value = "y"

        if low == "ї" and prev and prev not in "аеєиіїоуюя '’ʼ-":
            value = "i"

        if ch.isupper():
            value = value[:1].upper() + value[1:]

        result.append(value)

    return "".join(result)

def valid_uk(s):
    return (
        bool(re.search(r"[А-Яа-яІіЇїЄєҐґ]", s))
        and not re.search(r"[ЫыЭэЪъЁё]", s)
    )

labels = []
skipped = Counter()
seen = set()

with (root / "UA.txt").open(encoding="utf-8") as f:
    for line in f:
        a = line.rstrip("\n").split("\t")

        if len(a) < 19:
            continue

        gid = a[0]
        feature_class = a[6]
        feature_code = a[7]
        admin = a[10]
        population = int(a[14] or 0)

        if admin not in codes or feature_class != "P":
            continue

        if feature_code in {
            "PPLX", "PPLQ", "PPLH", "PPLW",
            "PPLCH", "PPLS"
        }:
            continue

        # Administrative centres and populated places
        # with at least 5,000 recorded inhabitants.
        admin_centre = feature_code in {
            "PPLA", "PPLA2", "PPLA3", "PPLA4", "PPLC"
        }

        if not admin_centre and population < 5000:
            continue

        uk_options = [
            n for n in alternates[gid]["uk"]
            if valid_uk(n["name"]) and not n["historic"]
        ]

        uk_options.sort(
            key=lambda n: (
                not n["preferred"],
                len(n["name"])
            )
        )

        if not uk_options:
            skipped["no language-tagged Ukrainian name"] += 1
            continue

        uk = uk_options[0]["name"]
        roman = romanize(uk)

        yi_options = [
            n for n in alternates[gid]["yi"]
            if re.search(r"[\u05D0-\u05EA]", n["name"])
        ]

        yi_options.sort(key=lambda n: not n["preferred"])

        yiddish = list(dict.fromkeys(
            n["name"] for n in yi_options
        ))

        lat, lon = float(a[4]), float(a[5])

        if gid in seen:
            continue
        seen.add(gid)

        kind = (
            "city" if population >= 50000
            or feature_code in {"PPLA", "PPLC"}
            else "town"
        )

        display = " ".join([roman, uk] + yiddish[:1])

        labels.append({
            "name": display,
            "kind": kind,
            "lat": lat,
            "lon": lon,
            "anchor": "gazetteer-coordinate",
            "geonames": gid,
            "population": population or None,
            "oblast": codes[admin],
            "names": {
                "uk": uk,
                "uk-Latn": roman,
                "yi": yiddish
            },
            "notes": (
                f"GeoNames https://www.geonames.org/{gid}/; "
                "CC BY 4.0; generated Ukrainian romanization; "
                "language-tagged Yiddish names where available."
            )
        })

labels.sort(
    key=lambda l: (-int(l["population"] or 0), l["name"])
)

if len(labels) < 80:
    raise SystemExit(
        f"Only {len(labels)} settlements found. "
        "Source not written."
    )

doc = {
    "source": SLUG,
    "coordinateMode": "geographic",
    "generatedBy": "scripts/generate-western-ukraine.py",
    "added": datetime.now(timezone.utc).isoformat(),
    "provenance": {
        "provider": "GeoNames",
        "license": "CC-BY-4.0",
        "url": "https://www.geonames.org/",
        "attribution": "Contains data from GeoNames",
        "modified": True
    },
    "labels": labels
}

out = Path("data/labels") / f"{SLUG}.json"
out.write_text(
    json.dumps(doc, ensure_ascii=False, indent=2)+"\n"
)

p = Path("data/source-priorities.json")
priorities = json.loads(p.read_text())
priorities[SLUG] = -2
p.write_text(json.dumps(priorities, indent=2)+"\n")

print("\n=== RESULTS ===")
print("Settlements:", len(labels))
print("Kinds:", dict(Counter(l["kind"] for l in labels)))
print("Oblasts:", dict(Counter(l["oblast"] for l in labels)))
print("Skipped:", dict(skipped))
print("With Yiddish:", sum(bool(l["names"]["yi"]) for l in labels))

print("\n=== LARGEST SETTLEMENTS ===")
for l in labels[:30]:
    print(l["name"], "|", l["population"])

print("\n=== YIDDISH COVERAGE ===")
for l in labels:
    if l["names"]["yi"]:
        print(l["name"])

print("\nSaved:", out)
print("Atlas database unchanged.")

import json
import math
import sqlite3
import struct
import zipfile
import shutil
import bisect
from pathlib import Path

DOWNLOADS = Path.home() / "Downloads"
CACHE = Path("research/cache/nhd")
CACHE.mkdir(parents=True, exist_ok=True)

GEOMETRY_SOURCE = (
    "River geometry: USGS National Hydrography Dataset, "
    "downloaded state GeoPackages. "
    "https://www.usgs.gov/national-hydrography/"
    "national-hydrography-dataset"
)

RIVERS = [
    {
        "name": "Panuwapskewtoq",
        "slug": "panuwapskewtoq",
        "modern": "Penobscot River",
        "states": ["Maine"],
        "spacing": 9,
        "minimum": 90,
        "maximum": 220,
        "bbox": (-69.15,44.40,-68.20,45.70),
        "notes": (
            "Peskotomuhkati-Wolastoqey name for the "
            "Penobscot River.\n\n"
            "Source: Peskotomuhkati-Wolastoqey Language Portal. "
            "https://pmportal.org/dictionary/p?page=7"
        )
    },
    {
        "name": "Newichawannock",
        "slug": "newichawannock",
        "modern": "Salmon Falls River",
        "states": ["New_Hampshire"],
        "spacing": 6,
        "minimum": 40,
        "maximum": 85,
        "bbox": (-71.20,43.05,-70.60,43.75),
        "notes": (
            "Indigenous name for the Salmon Falls River, "
            "interpreted as 'river with many falls'.\n\n"
            "Source: Town of Rollinsford. "
            "A Brief Overview of the History of Rollinsford. "
            "https://rollinsford.nh.us/history/\n\n"
            "Source: Old Berwick Historical Society. "
            "South Berwick's First People. "
            "https://www.oldberwick.org/history-articles/"
            "people/17th-century/south-berwicks-first-people.html"
        )
    },
    {
        "name": "Assabet",
        "slug": "assabet",
        "modern": "Assabet River",
        "states": ["Massachusetts"],
        "spacing": 6,
        "minimum": 35,
        "maximum": 80,
        "bbox": (-71.85,42.15,-71.20,42.55),
        "notes": (
            "Indigenous hydronym preserved in the modern "
            "name Assabet River. Probably Nipmuc in origin; "
            "precise etymology uncertain.\n\n"
            "Source: OARS. River Facts. "
            "https://oars3rivers.org/our-rivers/river-facts/"
        )
    }
]

ADDITIONAL_MAINE_RIVERS = [{'bbox': (-70.3, 43.65, -69.4, 45.85),
  'maximum': 330,
  'minimum': 180,
  'modern': 'Kennebec River',
  'name': 'Kinəpékʷihtəkʷ',
  'notes': 'Penobscot name for the Kennebec River.\n'
           '\n'
           'Source: Penobscot Dictionary, entry kinəpékʷihtəkʷ. '
           'https://penobscot-dictionary.appspot.com/entry/6359281855102976/',
  'slug': 'kinepekwihtekw',
  'spacing': 12,
  'states': ['Maine']},
 {'bbox': (-70.2, 43.75, -70.0, 43.88),
  'maximum': 15,
  'minimum': 2,
  'modern': 'Harraseeket River',
  'name': 'Harraseeket',
  'notes': 'Historical Indigenous hydronym preserved in the modern name Harraseeket '
           'River, near Freeport, Maine.',
  'slug': 'harraseeket',
  'spacing': 3,
  'states': ['Maine']},
 {'bbox': (-70.15, 44.05, -69.7, 44.45),
  'maximum': 70,
  'minimum': 5,
  'modern': 'Cobbosseecontee Stream',
  'name': 'Cobbosseecontee',
  'notes': 'Abenaki hydronym referring to the abundance of sturgeon.\n'
           '\n'
           'Source: J. Hammond Trumbull (1870). The Composition of Indian Geographical '
           'Names. https://www.bookrags.com/ebooks/18279/18.html',
  'slug': 'cobbosseecontee',
  'spacing': 5,
  'states': ['Maine']},
 {'bbox': (-70.0, 44.35, -69.55, 44.65),
  'maximum': 40,
  'minimum': 5,
  'modern': 'Messalonskee Stream',
  'name': 'Messalonskee',
  'notes': 'Indigenous hydronym preserved in the name Messalonskee Stream. Traditionally '
           'interpreted as referring to white clay; etymology uncertain.',
  'slug': 'messalonskee',
  'spacing': 5,
  'states': ['Maine']},
 {'bbox': (-69.4, 44.3, -68.9, 44.65),
  'maximum': 45,
  'minimum': 8,
  'modern': 'Passagassawakeag River',
  'name': 'Passagassawakeag',
  'notes': 'Wabanaki hydronym interpreted as a place for spearing sturgeon by '
           'torchlight.\n'
           '\n'
           'Source: US Fish and Wildlife Service (2012). Reviving a river: From the '
           'field. '
           'https://usfwsnortheast.wordpress.com/2012/06/12/reviving-a-river-from-the-field/',
  'slug': 'passagassawakeag',
  'spacing': 5,
  'states': ['Maine']}]

RIVERS.extend(ADDITIONAL_MAINE_RIVERS)

def normalize(s):
    return "".join(c for c in s.lower() if c.isalnum())

def find_gpkg(state):
    key = normalize(state)
    target = CACHE / f"{state}.gpkg"

    if target.exists():
        return target

    for p in DOWNLOADS.rglob("*.gpkg"):
        if p.is_file() and key in normalize(str(p.relative_to(DOWNLOADS))):
            return p

    for p in DOWNLOADS.rglob("*.zip"):
        if key not in normalize(p.name):
            continue
        if "nhd" not in p.name.lower():
            continue

        if not zipfile.is_zipfile(p):
            continue

        with zipfile.ZipFile(p) as z:
            members = [
                x for x in z.namelist()
                if x.lower().endswith(".gpkg")
            ]
            if not members:
                continue

            member = max(
                members,
                key=lambda x: z.getinfo(x).file_size
            )

            print("Extracting:", p.name, flush=True)

            temp = target.with_suffix(".tmp")

            with z.open(member) as src, temp.open("wb") as dst:
                shutil.copyfileobj(src, dst)

            temp.replace(target)
            return target

    raise FileNotFoundError(
        f"No NHD GeoPackage found for {state}"
    )

def decode_geometry(blob):
    b = bytes(blob)

    if b[:2] != b"GP":
        raise ValueError("Not a GeoPackage geometry")

    envelope = (b[3] >> 1) & 7
    offset = 8 + 8 * {
        0:0, 1:4, 2:6, 3:6, 4:8
    }[envelope]

    def read_wkb(pos):
        endian = "<" if b[pos] == 1 else ">"
        pos += 1

        typ = struct.unpack_from(endian+"I", b, pos)[0]
        pos += 4

        dims = 2
        if typ & 0x80000000:
            dims += 1
        if typ & 0x40000000:
            dims += 1

        if typ & 0x20000000:
            pos += 4

        typ &= 0x1fffffff

        if typ >= 3000:
            dims = 4
            typ -= 3000
        elif typ >= 2000:
            dims = 3
            typ -= 2000
        elif typ >= 1000:
            dims = 3
            typ -= 1000

        count = struct.unpack_from(endian+"I", b, pos)[0]
        pos += 4

        if typ == 2:
            pts = []

            for _ in range(count):
                coords = struct.unpack_from(
                    endian + "d"*dims, b, pos
                )
                pos += 8*dims

                pts.append((
                    round(coords[0],7),
                    round(coords[1],7)
                ))

            return [pts], pos

        if typ in (5,7):
            result = []

            for _ in range(count):
                lines, pos = read_wkb(pos)
                result.extend(lines)

            return result, pos

        raise ValueError(f"Unsupported WKB type: {typ}")

    return read_wkb(offset)[0]

def extract(gpkg, modern, bbox):
    print("Reading:", gpkg.name, flush=True)

    db = sqlite3.connect(
        gpkg.resolve().as_uri()+"?mode=ro",
        uri=True
    )

    try:
        tables = db.execute(
            "SELECT table_name,column_name,srs_id "
            "FROM gpkg_geometry_columns"
        ).fetchall()

        candidates = [
            x for x in tables
            if "flowline" in x[0].lower()
        ]

        if not candidates:
            raise RuntimeError("No flowline layer found")

        table, geom, srs = candidates[0]

        if srs not in (4269,4326):
            raise RuntimeError(
                f"Unsupported coordinate system: {srs}"
            )

        columns = {
            r[1].lower(): r[1]
            for r in db.execute(
                f'PRAGMA table_info("{table}")'
            )
        }

        namecol = columns.get("gnis_name")

        if not namecol:
            raise RuntimeError("GNIS_NAME column not found")

        sql = (
            f'SELECT "{geom}" FROM "{table}" '
            f'WHERE "{namecol}" = ? COLLATE NOCASE'
        )

        result = []

        west,south,east,north = bbox

        for (blob,) in db.execute(sql,(modern,)):
            if blob is None:
                continue

            for pts in decode_geometry(blob):
                if len(pts) < 2:
                    continue

                if any(
                    west <= x <= east and
                    south <= y <= north
                    for x,y in pts
                ):
                    result.append(pts)

        return result

    finally:
        db.close()

def km(a,b):
    x = (b[0]-a[0])*111.195*math.cos(
        math.radians((a[1]+b[1])/2)
    )
    y = (b[1]-a[1])*111.195

    return math.hypot(x,y)

def endpoint(p):
    return round(p[0],6),round(p[1],6)

def merge(lines):
    remaining = {}

    for line in lines:
        t = tuple(line)
        key = min(t,t[::-1])
        remaining[key] = list(line)

    chains = []

    while remaining:
        _, chain = remaining.popitem()

        changed = True

        while changed:
            changed = False

            for key,line in list(remaining.items()):
                a,b = endpoint(chain[0]),endpoint(chain[-1])
                c,d = endpoint(line[0]),endpoint(line[-1])

                if b == c:
                    chain.extend(line[1:])
                elif b == d:
                    chain.extend(line[-2::-1])
                elif a == d:
                    chain = line[:-1]+chain
                elif a == c:
                    chain = line[:0:-1]+chain
                else:
                    continue

                del remaining[key]
                changed = True
                break

        chains.append(chain)

    return chains

def distances(line):
    cumulative = [0.0]

    for a,b in zip(line,line[1:]):
        cumulative.append(
            cumulative[-1]+km(a,b)
        )

    return cumulative

def point_at(line,ds,d):
    d = max(0,min(d,ds[-1]))

    i = min(
        len(line)-2,
        max(0,bisect.bisect_right(ds,d)-1)
    )

    length = ds[i+1]-ds[i]
    t = (d-ds[i])/length if length else 0

    a,b = line[i],line[i+1]

    return (
        a[0]+t*(b[0]-a[0]),
        a[1]+t*(b[1]-a[1])
    )

success = []
failed = []

for r in RIVERS:
    name = r["name"]
    slug = r["slug"]

    print("\n=== OFFLINE:",name,"===",flush=True)

    out = Path(f"data/labels/{slug}-river.json")

    if out.exists():
        if json.loads(out.read_text()).get("labels"):
            print("ALREADY EXISTS:",name)
            success.append(name)
            continue

    try:
        lines = []

        for state in r["states"]:
            gpkg = find_gpkg(state)
            lines.extend(
                extract(gpkg,r["modern"],r["bbox"])
            )

        if not lines:
            raise RuntimeError("No matching named flowlines")

        chains = merge(lines)

        measured = [
            (line,distances(line))
            for line in chains
        ]

        total = sum(ds[-1] for line,ds in measured)

        print("Connected sections:",len(chains))
        print("Total centerline:",round(total,2),"km")

        if not r["minimum"] <= total <= r["maximum"]:
            raise RuntimeError(
                "Centerline length outside expected range"
            )

        labels = []

        for line,ds in sorted(
            measured,key=lambda x:x[1][-1],reverse=True
        ):
            length = ds[-1]

            if length < 1:
                continue

            count = max(1,round(length/r["spacing"]))

            for j in range(count):
                d = length*(j+0.5)/count

                lon,lat = point_at(line,ds,d)

                if any(
                    km((lon,lat),(x["lon"],x["lat"])) < 3
                    for x in labels
                ):
                    continue

                a = point_at(line,ds,d-0.3)
                b = point_at(line,ds,d+0.3)

                dx = (b[0]-a[0])*math.cos(math.radians(lat))
                dy = -(b[1]-a[1])

                angle = math.degrees(math.atan2(dy,dx))

                while angle > 90:
                    angle -= 180
                while angle < -90:
                    angle += 180

                labels.append({
                    "name":name,
                    "kind":"water",
                    "lat":round(lat,7),
                    "lon":round(lon,7),
                    "angle":round(angle,1),
                    "notes":r["notes"]+"\n\n"+GEOMETRY_SOURCE
                })

        if len(labels) < (1 if slug in {"harraseeket", "cobbosseecontee", "messalonskee", "passagassawakeag"} else 3):
            raise RuntimeError("Too few generated labels")

        payload = {
            "source":slug+"-river",
            "added":"2026-12-18",
            "coordinateMode":"geographic",
            "labels":labels
        }

        out.write_text(
            json.dumps(payload,ensure_ascii=False,indent=2)+"\n"
        )

        print("SUCCESS:",name,len(labels),"labels",flush=True)
        success.append(name)

    except Exception as e:
        print("FAILED:",name,str(e),flush=True)
        failed.append(name)

print("\n=== OFFLINE RESULTS ===")
print("SUCCESS:",success)
print("FAILED:",failed)

if not success:
    raise SystemExit("No rivers generated.")

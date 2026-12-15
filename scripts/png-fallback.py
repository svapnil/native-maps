#!/usr/bin/env python3

"""
Native Maps: PNG fallback ingestion.

Use when the original layered PSD is unavailable.

Commands:
  prepare  - Generate overview, tiles, sheets and manifest
  merge    - Merge reviewed transcriptions into source config
  audit    - Report tile review coverage and label inventory

Never replace a usable PSD with a PNG unnecessarily.
"""

import argparse
import json
import hashlib
import math
import unicodedata
from collections import Counter
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent

KINDS = {
    "city", "town", "neighborhood",
    "region", "water", "park"
}

def save_json(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(
        json.dumps(data, ensure_ascii=False, indent=2) + "\n"
    )

def load_json(path):
    return json.loads(path.read_text())

def fold(name):
    return unicodedata.normalize("NFC", name).casefold()

def workspace(slug):
    return ROOT / ".cache/png-fallback" / slug

def prepare(args):
    src = Path(args.image).resolve()
    out = workspace(args.slug)

    tiles = out / "tiles"
    sheets = out / "sheets"

    tiles.mkdir(parents=True, exist_ok=True)
    sheets.mkdir(parents=True, exist_ok=True)

    if (out / "manifest.json").exists():
        raise SystemExit(
            "Workspace already exists. Preserve or rename it "
            "before preparing again."
        )

    im = Image.open(src).convert("RGBA")

    bg = Image.new("RGBA", im.size, "black")
    bg.alpha_composite(im)
    im = bg.convert("RGB")

    W, H = im.size

    overview = im.copy()
    overview.thumbnail(
        (2000, 2000),
        Image.Resampling.LANCZOS
    )
    overview.save(out / "overview.png")

    manifest = {
        "slug": args.slug,
        "image": str(src.relative_to(ROOT)),
        "width": W,
        "height": H,
        "tileSize": args.size,
        "stride": args.stride,
        "tiles": []
    }

    with src.open("rb") as f:
        manifest["sha256"] = hashlib.file_digest(
            f, "sha256"
        ).hexdigest()

    for y in range(0, H, args.stride):
        for x in range(0, W, args.stride):

            crop = im.crop((
                x, y,
                min(x + args.size, W),
                min(y + args.size, H)
            ))

            sample = crop.resize((80, 80))

            occupancy = sum(
                max(pixel) > 50
                for pixel in (
                    sample.get_flattened_data()
                    if hasattr(sample, "get_flattened_data")
                    else sample.getdata()
                )
            ) / 6400

            tile_id = f"x{x}_y{y}"

            entry = {
                "id": tile_id,
                "x": x,
                "y": y,
                "width": crop.width,
                "height": crop.height,
                "occupancy": round(occupancy, 4),
                "status": "pending"
            }

            if occupancy == 0:
                entry["status"] = "empty"
            else:
                crop.save(tiles / f"{tile_id}.png")

            manifest["tiles"].append(entry)

    active = [
        t for t in manifest["tiles"]
        if t["status"] != "empty"
    ]

    # Keep each upload batch within 20 files.
    per_sheet = max(2, math.ceil(len(active) / 20))

    try:
        font = ImageFont.truetype(
            "/System/Library/Fonts/Supplemental/Arial.ttf",
            32
        )
    except OSError:
        font = ImageFont.load_default()

    for i in range(0, len(active), per_sheet):
        batch = active[i:i + per_sheet]

        images = [
            Image.open(tiles / f'{t["id"]}.png')
            for t in batch
        ]

        sheet = Image.new(
            "RGB",
            (
                max(p.width for p in images),
                sum(p.height + 55 for p in images)
            ),
            "white"
        )

        draw = ImageDraw.Draw(sheet)
        y = 0
        sheet_name = f"sheet_{i // per_sheet + 1:02d}.png"

        for t, crop in zip(batch, images):

            draw.text(
                (15, y + 8),
                t["id"],
                font=font,
                fill="black"
            )

            sheet.paste(crop, (0, y + 55))

            t["sheet"] = sheet_name
            t["sheetX"] = 0
            t["sheetY"] = y + 55

            y += crop.height + 55

        sheet.save(sheets / sheet_name)

    save_json(out / "manifest.json", manifest)

    save_json(out / "review.json", {
        "reviewedTiles": [],
        "labels": []
    })

    print(f"Source: {src.name}")
    print(f"Dimensions: {W} x {H}")
    print(f"Nonempty tiles: {len(active)}")
    print(f"Sheets: {math.ceil(len(active)/per_sheet)}")
    print(f"Workspace: {out}")

def merge(args):
    out = workspace(args.slug)
    manifest = load_json(out / "manifest.json")
    review = load_json(out / "review.json")

    config_path = ROOT / "data/sources" / (
        args.slug + ".json"
    )
    config = load_json(config_path)

    if config.get("format") != "png":
        raise SystemExit("Source must be a PNG config.")

    if config["image"]["sha256"] != manifest["sha256"]:
        raise SystemExit("Source image hash mismatch.")

    tiles = {
        t["id"]: t for t in manifest["tiles"]
    }

    labels = config.setdefault("extraLabels", [])
    before = len(labels)

    for entry in review["labels"]:

        tile = tiles[entry["tile"]]
        name = entry["name"]
        kind = entry["kind"]

        if kind not in KINDS:
            raise ValueError(f"Invalid kind: {kind}")

        x = float(entry["x"])
        y = float(entry["y"])

        if not (
            0 <= x < tile["width"]
            and 0 <= y < tile["height"]
        ):
            raise ValueError(
                f"Invalid tile coordinates: {name}"
            )

        px = round(tile["x"] + x)
        py = round(tile["y"] + y)

        duplicate = any(
            fold(old["name"]) == fold(name)
            and old["kind"] == kind
            and math.hypot(
                old["px"] - px,
                old["py"] - py
            ) < args.duplicate_px
            for old in labels
        )

        if duplicate:
            continue

        label = {
            "name": name,
            "kind": kind,
            "px": px,
            "py": py,
            "anchor": "manual-raster",
            "notes": entry.get(
                "notes",
                "Visually transcribed from original PNG"
            )
        }

        for key in ("angle", "style", "lat", "lon"):
            if key in entry:
                label[key] = entry[key]

        labels.append(label)

    save_json(
        out / "config-before-merge.json",
        load_json(config_path)
    )

    save_json(config_path, config)

    print(f"Added: {len(labels) - before}")
    print(f"Total source labels: {len(labels)}")
    print(f"Next: npm run ingest -- check {args.slug}")

def audit(args):
    out = workspace(args.slug)
    manifest = load_json(out / "manifest.json")
    review = load_json(out / "review.json")

    required = {
        t["id"] for t in manifest["tiles"]
        if t["status"] != "empty"
    }

    reviewed = set(review["reviewedTiles"])
    pending = required - reviewed

    print(
        f"Reviewed tiles: "
        f"{len(required & reviewed)}/{len(required)}"
    )

    print(f"Pending tiles: {len(pending)}")

    for tile in sorted(pending):
        print("  PENDING:", tile)

    config_path = ROOT / "data/sources" / (
        args.slug + ".json"
    )

    if config_path.exists():
        config = load_json(config_path)
        labels = config.get("extraLabels", [])

        print("\nSource label inventory:")

        for kind, count in sorted(Counter(
            l["kind"] for l in labels
        ).items()):
            print(f"  {kind}: {count}")

        print(f"  TOTAL: {len(labels)}")
        print(
            f"  DISTINCT: "
            f"{len(set(l['name'] for l in labels))}"
        )

        print(
            f"  Control points: "
            f"{len(config.get('controlPoints', []))}"
        )

    if pending:
        raise SystemExit(
            "\nINCOMPLETE: unreviewed tiles remain."
        )

    print("\nAll nonempty tiles marked reviewed.")
    print("Visual completeness still requires verification.")

parser = argparse.ArgumentParser()
sub = parser.add_subparsers(
    dest="command", required=True
)

p = sub.add_parser("prepare")
p.add_argument("slug")
p.add_argument("image")
p.add_argument("--size", type=int, default=1600)
p.add_argument("--stride", type=int, default=1400)
p.set_defaults(func=prepare)

p = sub.add_parser("merge")
p.add_argument("slug")
p.add_argument("--duplicate-px", type=float, default=60)
p.set_defaults(func=merge)

p = sub.add_parser("audit")
p.add_argument("slug")
p.set_defaults(func=audit)

args = parser.parse_args()

if args.command == "prepare":
    if not 0 < args.stride <= args.size:
        parser.error("Require 0 < stride <= size")

args.func(args)

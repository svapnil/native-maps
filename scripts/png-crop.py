import argparse
from pathlib import Path
from PIL import Image

parser = argparse.ArgumentParser()
parser.add_argument("image")
parser.add_argument("cx", type=int, nargs="?")
parser.add_argument("cy", type=int, nargs="?")
parser.add_argument("width", type=int, nargs="?")
parser.add_argument("height", type=int, nargs="?")
parser.add_argument("--overview", type=int)
args = parser.parse_args()

path = Path(args.image)
im = Image.open(path)
W, H = im.size

outdir = Path(".cache/crops")
outdir.mkdir(parents=True, exist_ok=True)

print(f"Source: {path}")
print(f"Dimensions: {W} × {H}")

if args.overview:
    im.thumbnail(
        (args.overview, args.overview),
        Image.Resampling.LANCZOS
    )
    out = outdir / f"{path.stem}__overview.png"
    im.save(out)
    print(f"Overview: {im.width} × {im.height}")
else:
    if None in (args.cx, args.cy, args.width, args.height):
        parser.error("Provide cx cy width height or --overview")

    left = max(0, args.cx - args.width // 2)
    top = max(0, args.cy - args.height // 2)
    right = min(W, left + args.width)
    bottom = min(H, top + args.height)

    crop = im.crop((left, top, right, bottom))

    out = outdir / (
        f"{path.stem}__{args.cx}_{args.cy}.png"
    )

    crop.save(out)

    print(
        f"Crop: {crop.width} × {crop.height} "
        f"at {left},{top} of {W}×{H}"
    )

print(out)

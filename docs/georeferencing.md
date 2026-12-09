# Georeferencing labels from a map image

How we turn a label's position in a source image (PSD or PNG) into
latitude/longitude, as done by `scripts/import-labels.mjs`. For PSDs, label
positions come from the text layers ([psd-ingestion.md](psd-ingestion.md)), and
control points can be given by label name.

## Why it works

The source image is a screenshot of a slippy map (Google Maps style), which is
drawn in **Web Mercator** with north up and no rotation. In that projection:

- **x pixels are linear in longitude:** `lon = a·px + b`
- **y pixels are linear in Mercator y**, not in latitude:
  `mercY(lat) = c·py + d`, where `mercY(lat) = ln(tan(π/4 + lat/2))`

So the whole image is described by four numbers (`a, b, c, d`). The two axes
are independent: x only depends on longitude, y only on latitude.

Treating y as linear in plain latitude would be wrong. The error grows with the
image's north–south extent. It's small for one metro area but noticeable over a
larger region.

## Procedure

1. **Transcribe labels.** For each label, record its name, its `kind`, and the
   pixel at the **centre of the text** (`px`, `py`) in the full-resolution image.
2. **Choose control points.** Pick places whose real location you know and whose
   label you can find in the image. Record their pixel position (same convention
   as above) and their real `lat`/`lon` (e.g. from OSM or Wikipedia).
3. **Fit.** For x and y separately, run an ordinary least-squares line fit:
   - x: fit `lon` against `px` to get `a, b`
   - y: fit `mercY(lat)` against `py` to get `c, d`
4. **Convert** every label:
   `lon = a·px + b`, `lat = invMercY(c·py + d)`,
   where `invMercY(y) = (360/π)·atan(eʸ) − 90`.
5. **Check residuals.** The script converts each control point back and prints
   how far it lands from its true location, in metres. One point with a much
   larger error than the rest usually means a typo or the wrong town.

Two control points are the minimum, since each axis needs two values. Use 4 or
more so that least squares averages out label-placement noise.

## Choosing good control points

- **Spread them out:** near the corners and edges of the image in both x and y.
  Points bunched together give a poor estimate of scale.
- **Prefer small towns with unambiguous centres** over big cities or regions.
  A city label's text could sit anywhere over a large area.
- **Expect an offset.** Map renderers place label text *beside* the town's dot,
  not on it. That alone causes residuals of about 0.5–1.5 km at a metro zoom
  level. This is fine for labels. If you need better accuracy, use features
  with exact positions as control points instead, such as a bridge, a pier tip,
  or a highway shield at an interchange.

## Mockup results (`data/labels/mockup.json`, 2576×1450 px)

| Control point | Residual |
|---|---|
| Rippowam / Stamford | 142 m |
| Ompoge / Perth Amboy | 303 m |
| Seacaucus / Secaucus | 80 m |
| Ma·ma·rahne·k / Mamaroneck | 1455 m |
| Setauket | 1365 m |

The fitted scale is about 1713 px per degree of longitude. That matches a
Google zoom of ~10.2 on a 2× (retina) screenshot, which is a useful sanity
check for any new image. A consistent px/° between pairs of control points
means the image really is unrotated Web Mercator.

## Tsenacommacah–Wobanaki PSD (19900×16000 px)

17 control points from Pascoag, RI to Occoquan, VA, all town labels whose
names survive as modern place names. The scale is about 2911 px per degree of
longitude. Residuals are 0.2–0.7 km for most anchors, and 1.2–3.7 km for
Poughquag, Amawalk, Paxtang, Copiague and Misquamicut, where the historical
name probably covers a larger area than the modern town. Absegami was dropped
(8.4 km off), because it most likely names Absecon Island, not the town of Absecon.

This image is a hand-aligned mosaic of about 100 screenshots. A single global fit
working this well means the stitching is accurate. If a future mosaic shows
residuals that grow in one region, fit that region separately.

## When this technique doesn't apply

- **Rotated, skewed or hand-drawn maps:** use a 6-parameter affine fit (or
  more), with more control points.
- **Images stitched from several screenshots:** each tile may have its own
  offset. Georeference each piece separately, or give the image's labels in
  separate JSON files, each with its own control points.
- **Very large extents:** still fine, because the Mercator y step handles latitude.

## Escape hatch

Any label in a JSON file may give `lat`/`lon` directly. The import uses those
values and skips the transform, which is useful for hand-fixing outliers.

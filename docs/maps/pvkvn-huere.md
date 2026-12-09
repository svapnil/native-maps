# Pvkvn-Huere

`data/sources/pvkvn-huere.json` · `sources/indigenous-place-names-2026-12-08/Pvkvn Huere (2) (1).psd`

- 2660×1510 px, a single Google Maps screenshot of metro Atlanta, Georgia
  (≈33.57–34.00 N, 84.88–83.97 W): Marietta and Duluth at the top, Douglasville
  on the left, Stockbridge and Conyers on the right, the airport at the bottom.
- 12 text layers → 12 places. Nothing skipped. By kind: water 11, region 1.
- Muskogee (Creek) names:
  - `Cvto-hōcce-hacce` (5 labels) runs along the Chattahoochee River.
  - `Uē-lane` (6 labels) follows the South River, which flows southeast from
    East Point and Atlanta.
  - `Pvkvn-Huere` is the title. It sits just east of the Chattahoochee, near the
    mouth of Peachtree Creek. That's where the Creek town of Standing Peachtree
    stood (*pvkvn* = peach), and Peachtree is the source of Atlanta's many
    "Peachtree" names.
- One non-text layer, `Screenshot from 2024-06-03 23-17-00`, is the basemap
  image itself and isn't imported.

## Style → kind

| Style | Count | Kind | Reason |
|---|---|---|---|
| Roboto-Regular 16–18 px blue `[77,129,198]` | 11 | water | Rotated labels that follow the Chattahoochee and South River in the crops |
| Roboto-Medium 29–31 px black `[0,0,0]` | 1 | region | The map's only large label, its title. `add` suggested `city` (it matches the Tsenacommacah–Wobanaki city style), but the skill treats a map title as `region` |

## Georeferencing

The point labels are river names, so they can't serve as anchors. All 14 control
points are explicit pixels on highway interchanges and road crossings visible in
the basemap. Each pixel was read from a 4× zoomed crop. Each lat/lon is where the
two roads' OpenStreetMap centerlines cross (Overpass query, both carriageways
averaged):

- I-285 with I-75 (NW and S), I-85 (NE and SW), I-20 (W and E) and GA 400;
- I-20 with the Downtown Connector, GA 6 and GA 124;
- I-75 × GA 120 and I-85 × GA 120;
- GA 5 × GA 92 (Douglasville) and GA 155 × GA 138 (Stockbridge).

Residuals are 18–208 m, median ≈ 75 m, with no directional trend. A single
north-up Web-Mercator fit holds. The SW and S-central areas (south of
Douglasville, Fairburn) have no anchors; the nearest are GA 5 × GA 92 and the
airport interchange.

**Independent checks** (no river labels are control points; distances to the
OSM river lines):

- All 5 `Cvto-hōcce-hacce` labels lie 0.16–0.30 km from the Chattahoochee River.
- 5 of the 6 `Uē-lane` labels lie 0.03–0.14 km from the South River.
- The westernmost `Uē-lane` (px 1510,1115, near GA 54) is 3.5 km from the
  mapped OSM South River line. The basemap draws no river line there, so the
  label probably marks the stream's upper course near East Point and Lakewood,
  upstream of where OSM's named way begins. Kept.
- `Pvkvn-Huere` lands 0.56 km east of the Chattahoochee, about 1.5 km north of
  the Peachtree Creek confluence.

## Open questions

- **Title kind.** `Pvkvn-Huere` is imported as `region`, the skill's default for
  a map title. It probably names the Standing Peachtree town site (or the
  Atlanta area in general). If it means the village, `town` (with a point near
  the Peachtree Creek confluence) may fit better.
- **Is `Uē-lane` the South River?** Its labels follow the South River, but the
  identification hasn't been confirmed. The westernmost label is 3.5 km off the
  OSM line (see above).
- **Overlap.** This map covers central Atlanta. Any other Creek or Cherokee map
  covering Atlanta will overlap it, and priority order is still to be set.

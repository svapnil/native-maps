# Tsenacommacah–Wobanaki

`data/sources/tsenacommacah-wobanaki.json` · `sources/indigenous-place-names-2026-12-08/Tsenacommacah-Wobanaki (13) (5) (5).psd`

- 19900×16000 px. It covers southern New England, Long Island, NYC, NJ,
  eastern PA, and the Chesapeake/Potomac region.
- 922 text layers → 827 places. Skipped: 74 hidden, 13 empty, 3 stacked duplicates.
  6 `Village`/`VILLAGE` descriptors were joined (e.g. `Tessamatuck Village`,
  `ANAQUASHATANIK VILLAGE`).
  By kind: town 293, water 426, neighborhood 55, city 21, region 17, park 15.
- The large gray style (≈28 px, e.g. Metouac, Səkətəm Ahkəy, Matthabanks) is a
  `region`. The app keeps the source casing: all-caps regions are letter-spaced,
  mixed-case ones are drawn as large plain labels.
- The basemap is a hand-aligned mosaic of about 100 Google Maps screenshots, yet a
  single Web-Mercator fit holds across the whole image: 17 anchors from
  Rhode Island to Virginia, median residual ≈ 0.55 km. Independent checks:
  Coaquannock lands about 1.6 km from central Philadelphia, and the 13 Patawomke
  labels trace the Potomac through Washington, D.C.

## Open questions

- Flattened layers `rusty`, `shackleford` and `unnamed` aren't imported. They
  look like highway shields, but haven't been checked.

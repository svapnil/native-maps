# CelticLand

`data/sources/celticland.json` · `sources/indigenous-place-names-2026-12-08/CelticLand (24) (3).psd`

- 4200×4200 px. Covers Ireland, Great Britain (to Shetland), the Isle of Man,
  the Channel Islands, Brittany and northern France. A separate raster layer
  (`keltion etruria venice`) adds a strip of eastern France and Switzerland
  (Lugudunon, Turīkon).
- The basemap is a mosaic of about 20 Google Maps screenshots, plus the continental layer.
  Each settlement has a separate dot layer (`Layer 5 copy N`, `smalltown dot copy N`).
- 231 text layers → 210 places. Skipped: 9 hidden, 12 empty (the `?`-font
  cluster: blank text layers with zero size), 0 stacked duplicates.
  By kind: town 129, city 61, region 19, water 1.

## Style → kind

| Style | Count | Kind | Why |
|---|---|---|---|
| Roboto-Regular 15 px black | 129 | town | Smallest settlement tier, each with a small dot (Pwllheli, Ulapul, Kiberen). |
| Roboto-Regular 18 px black | 30 | city | Middle tier (Sligeach, Port Láirge, Brest…). The skill puts all larger tiers under `city`, but this tier also has fairly small towns such as Bré, Trá Lí and Baile Laobhainn. See open questions. |
| Roboto-Regular 20 px black | 21 | city | Regional cities (Corcaigh, Caerdydd, Obar Dheathain). |
| Roboto-Medium 23 px black | 10 | city | Capitals and major cities (Baile Átha Cliath, Londinion, Parision). |
| Roboto-Italic 17 px black | 15 | region | Nations and islands: Éire, Albiion, Mannin, Ixtin (Wight), Jerzeneg, Gwernenez, ar Gerveur, and the Hebrides (Ìle, Diùra, Na Hearadh…). Each one is centred on its island in the crop. |
| Roboto-Medium 17 px [58,60,77], letter-spaced caps | 3 | region | Archipelagos: SEALTAINN, ARCAIBH, NA HEILEANAN SIAR. They are rotated about −60°. |
| Roboto-Regular 17 px black | 1 (+2 hidden) | region | Ynys Môn (Anglesey) is set in upright type at an island position. Its range (16.5–17.4) is kept off the 18 px city tier. |
| Roboto-Regular 16.7 px blue [77,129,198] | 1 | water | Loch nEathach (Lough Neagh) is the only water label. |

## English vs old names

- `London` (Medium 23 px) is a **hidden** layer stacked on the visible
  `Londinion`. Hidden layers are skipped, so only Londinion is imported. I added
  no rule or exclusion for it.
- Other hidden layers are not imported either: `Kemper` (a duplicate of the visible Kemper),
  `Llanelli`, `Gwengamp`, `Lios Dúin Bhearna`, `Áth Dara`, `Reudied` (it sits on
  Naoned) and `Mòr-thìr` ×2 (the Mainland of Orkney and of Shetland).
- A few non-text layers are working annotations or basemap images, not labels. None is imported.

## Georeferencing

15 control points, all at **settlement-dot centres**
(explicit `px`/`py`), spread from Lerwick to Orléans and from Cahersiveen to
Colchester: Lerwick, Kirkwall, Stornoway, Wick, Aberdeen, Mallaig, Port Ellen,
Clifden, Cahersiveen, Holyhead, Colchester, Truro, Brest, Caen, Orléans.
Residuals are 0.17–1.57 km (median ≈ 0.7 km), with no directional trend.
The fitted x and y scales agree to 0.08% (≈136 px per degree of longitude), so the map is
north-up Web Mercator, and the mosaic pieces line up well.

Independent checks (dot centres → fit, not control points): Belfast 0.6 km,
Cork 0.5, Galway 0.7, Donegal 0.8, Elgin 1.0, Fort William 0.3, Fishguard 0.7,
Kinsale 0.2, Quimper 0.15, Quiberon 0.55, Rennes 0.5, Pornic 0.0. On the separate
continental layer: Zürich 1.0 km, Geneva 1.6 km, Lyon 2.6 km.
Imported label positions are text centres, which sit about 6–10 km from their dots at
this scale (≈0.6 km/px). For example, Pennsans lands about 20 km west of Penzance because
the label is set to the left of its dot.

## Open questions

- Should the 18 px tier be `town` rather than `city`? It includes Bré, Trá Lí,
  Beannchar and Baile Laobhainn. For now it follows the skill's rule that any tier above the smallest is a city.
- The hidden alternates (`London`, `Llanelli`, `Gwengamp`, `Lios Dúin Bhearna`,
  `Áth Dara`, `Reudied`, `Mòr-thìr` ×2) are not imported. Were they meant to be
  shown?
- `Albiion` keeps the source spelling (double i).
- Positions are label centres, not dots, so labels sit 5–20 km from their towns. Snapping
  labels to the nearest dot layer would need tooling support.

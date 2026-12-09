# Pölåbă · Łužica · Česko · Slovensko (+Panónia) · Slovenija

`data/sources/polaba-uzica-cesko-slovensko-panonia-i-slovenija.json` · `sources/indigenous-place-names-2026-12-08/Pölåbă Łužica Česko Slovensko (+Panónia) i Slovenija (10) (2) (1).psd`

- 2700×2838 px, about 182 px per degree of longitude (≈ 0.55 km/px at 50° N).
  It covers about 54.5° N 8.8° E (Holstein/Mecklenburg) to 44.4° N 23.6° E
  (Belgrade/Banat): the Wendland and Mecklenburg, Lusatia, Saxony, Czechia,
  Slovakia, Austria, Hungary, Slovenia and the Trieste/Gorizia area, plus
  Warsaw at the north-east edge.
- The basemap is a mosaic of about 30 Google Maps screenshots (Czech-language
  tiles in places). Only the live text layers are ingested. Basemap names that
  weren't overpainted (Kolín, Pardubice, Ljubljana…) are not places in this map.
- 184 places. Skipped: 3 hidden, 15 empty (including 5
  combining inverted breves `̑`, 2 acute accents `´` and an ogonek `˛` that sit
  over letters as diacritic patches), and 4 excluded fragments (see below).
  9 two-line names were joined.
  By kind: town 149, city 25 (including 2 hand-added), water 10 (including 1 hand-added).

## Style → kind

| Style | Count | Kind | Why |
|---|---|---|---|
| Roboto-Regular 11–13 px black | 148 | town | Smallest tier; every crop shows a small town dot (Zverin, Budyšin, Snina). |
| Roboto-Medium 12–14 px black | 12 | city | Middle tier: regional centres (Plzeň, Linec, Chóśebuz, Pečuh, Trst, Beograd, Prešov/Пряшів). |
| Roboto-Medium 17–19 px black | 11 | city | Largest tier: capitals and metropoles (Praha, Viedeň, Budapešť, Warszawa, Lipsk, Drježdźany, München, Gradec, Košice/Кошіцї). |
| Roboto-Regular 13–15 px `[17,102,115]` | 9 (+1 extra) | water | Teal text along rivers and Lake Balaton (Låbü, Łobjo, Dunaj, Tisa/Тиса, Дунав, Blatenské jazero). |
| DejaVuSans 10–12 px black | 1 | town | Single label `Otin` beside a town dot in Holstein (Eutin?), set in DejaVu for the Polabian diacritics. |

The map has no region, country or title labels.

### Fixes in the config

- **Two-line names joined** with `joinToNearest` (each pair is 12–16 px apart,
  60 px for the lake): Bejdov nad Jívicí, Nové Mesto nad Tisou, Nové Mesto pod
  Šiatrom, Viedenské Nové Mesto, Špital ob Dravi, Šentvid ob Glini, Blatenski
  Kostel, Itfalău sau Uifalău (kept as one string: it gives two forms joined by
  "sau" = "or"), and the water label Blatenské jazero.
- **Patch layers excluded:** `a` (overpaints the basemap's "Berlin" to read
  "Barlin"), `o` (letter patch on Püdstopomĕ), `Králové`, `La`.
- **extraLabels** for names that are partly basemap pixels and partly text:
  `Barlin` (city, Berlin), `Hradec Králové` (city; "Hradec" is basemap pixels),
  `Labe` (water near Kolín; text "La" + basemap "be").

## Georeferencing

At this scale a label's centre sits 15–30 px (8–15 km) beside its town dot, so
label-name anchors would be poor. Every control point is therefore an explicit
`px/py` on the **Google town dot** of a well-known city, read from a 4×
enlarged `psd:crop`. 16 anchors, from Zverin/Schwerin and Wkryujście/Ueckermünde
in the north to Trst/Trieste, Celovec/Klagenfurt and Beograd in the south, and
München in the west to Snina and Debrețin in the east.

- Residuals 10–975 m, median ≈ 330 m. The largest are Trst (975 m), Celovec
  (817 m) and Wkryujście (751 m). No directional trend, so a single north-up Web
  Mercator fit holds across the mosaic (fitted x/y scale ratio 0.9997).
- Råztük (Rostock) was left out: its dot fit 2.4 km off with the coordinates I
  had, and I wasn't sure of Google's pin position for Rostock.
- **Independent checks** (dot pixel → fit → known position, not anchors):
  Plzeň 0.5 km, Graz 0.4 km, Miskolc 1.1 km, Bautzen 0.2 km, Görlitz 1.2 km,
  Cottbus 0.6 km, Linz 0.4 km, Košice 0.3 km, Szeged 0.3 km.
- The imported **label** positions (text centres) are 3–15 km from the real
  places, almost always to the east, because labels sit right of their dots
  (e.g. Chóśebuz 3 km, Plzeň 8.6 km, Košice 14 km, Barlin 9.7 km). That's the
  label offset, not a fit error. Blatenské jazero lands in Lake Balaton and Dunaj
  on the Danube near Esztergom.

## Likely overlaps

The south-east corner (Beograd, Дунав, Segedin/Сегедин, Vašarhelj/Вашархељ,
Crnograd/Црноград, Тиса) probably overlaps the Romi–Kurdistan–Caucasus–Ukraina–
Tatarstan–Anadolu ve Balkanlar map. Cross-map de-duplication only replaces
same-name labels within the kind distance, so a different endonym for the same
city will appear twice.

## Open questions

- **Same place in two scripts**, kept as two labels (default): Košice/Кошіцї,
  Prešov/Пряшів, Bardejov/Бардеёв, Stará Ľubovňa/Стара Любовня, Humenné/Гуменне,
  Michalovce/Михалївцї, Snina/Снина (Rusyn), Segedin/Сегедин, Vašarhelj/Вашархељ,
  Crnograd/Црноград (Serbian), and Tisa/Тиса on separate stretches of the river.
- **Label offset of 8–15 km.** Is that acceptable, or should the city/town
  labels be snapped to their dots (per-label `lat`/`lon`)?
- `Barlin`, `Hradec Králové` and `Labe` were rebuilt by hand from patched
  basemap text. Check that they're wanted. Similar partial patches may exist in
  the flattened screenshot layers and weren't searched for exhaustively.
- `Otin` is classified as a town; it's probably Eutin, but that's not verified.
- Medium 13 px is classed `city` (same as the 18 px tier). Make it `town` if
  the app should show only capitals as cities.

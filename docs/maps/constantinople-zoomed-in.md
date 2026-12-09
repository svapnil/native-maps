# Constantinople (zoomed in)

`data/sources/constantinople-zoomed-in.json` · `sources/indigenous-place-names-2026-12-08/Constantinople Zoomed In (2) (1).psd`

- 1488×821 px, a single Google Maps screenshot (one `Background` layer), north-up
  Web Mercator at about 5,860 px per degree of longitude (≈ 67 px/km). It covers
  central Istanbul: the historic peninsula, the Golden Horn up to its head,
  Galata/Pera and Beşiktaş, the Bosphorus north to Arnavutköy, and Üsküdar to Kadıköy
  on the Asian side. West edge ≈ Zeytinburnu, east edge ≈ Kozyatağı.
- 25 text layers → 22 places. Skipped: 1 hidden (`PALATION ΠΑΛΆΤΙΟΝ`), 1 empty, and 1 merged by the join below.
  The Golden Horn's name is split across two layers, `Κεράτιος` and `Κόλπος`;
  `joinToNearest` (text `Κόλπος`, 80 px) joins them into `Κεράτιος Κόλπος` (57 px apart).
  By kind: neighborhood 12, town 5, water 3, city 1, park 1.
- Labels are bilingual in one layer: Latin transliteration and then Greek
  (`FANARI ΦΑΝΆΡΙ`, `Skoutario Σκουτάριο`), and the cemetery is English + Armenian.
  As per the unattended default, each is kept as one string.

## Style → kind

| Style | Count | Kind | Why |
|---|---|---|---|
| Roboto-Medium 12 px caps `[64,64,64]` | 12 | neighborhood | Historic quarters of the city (Fanari, Blakhernai, Pera, Galatas, Tatavla, Kontoskalio, Epta Pyrgoi, Mesakhori…). Mimics Google's own neighbourhood style. |
| Roboto-Regular 15 px black `[0,0,0]` | 5 | town | Separate settlements outside the walled city: Mega Reuma (Arnavutköy), Skoutario (Üsküdar), Angyrokhorio, Chalcedon (Kadıköy), Elaiona Akra (Zeytinburnu). One tier larger than the quarters, but much smaller than the city label. |
| Roboto-Medium 26 px black | 1 | city | `Constantinople Κωνσταντινούπολη`, the map title, placed on the historic peninsula. Used `city`, not `region`, because it names a city and sits on it. |
| Roboto-Regular 13 px blue `[41,139,185]` | 4 → 3 | water | Βόσπορος (twice, along the strait) and Κεράτιος + Κόλπος (Golden Horn, joined). |
| Roboto-Regular 7 px dark green `[0,64,0]` | 1 | park | Surp Hagop Armenian Cemetery, on a green area in Şişli/Harbiye. |

## Control points

All the labels sit beside their areas rather than on a point, so every anchor is an
explicit pixel on a sharp feature. Each pixel was read from 8–16× `psd:crop`
enlargements. Coordinates come from OpenStreetMap geometry (OSM API 0.6),
matched by overlaying the OSM coastline on the crop. The overlays match Google's
coastline shapes to within ~2 px.

| Pixel | Feature | lat, lon | Residual |
|---|---|---|---|
| 518.5, 274.5 | Haliç Bridge, midpoint of the Golden Horn crossing | 41.04337, 28.94184 | 55 m |
| 694, 471.5 | Galata Bridge, south (Eminönü) end | 41.01820, 28.97198 | 26 m |
| 782.5, 484 | Seraglio Point (Sarayburnu), NE corner of the tip | 41.01736, 28.98669 | 72 m |
| 1060.5, 263.5 | 15 July Martyrs (Bosphorus) Bridge, mid-strait | 41.04555, 29.03425 | 42 m |
| 629.5, 625.3 | Yenikapı reclamation, east tip of the mole | 40.99832, 28.96107 | 35 m |
| 223, 781.5 | Zeytinburnu small harbour, western long pier tip | 40.97809, 28.89064 | 32 m |
| 1184, 39 | Asian Bosphorus shore, corner where the coast turns east (north of Çengelköy) | 41.07428, 29.05584 | 8 m |

Residuals are 8–72 m (≤ 5 px). Coverage spans x 223–1184 and y 39–782. The
easternmost ~300 px (Kadıköy's hinterland) has no anchor, but it's a
single screenshot, so the fit extrapolates safely. Not used: the Haydarpaşa
breakwater (Google draws it differently from OSM, ~6 px ambiguity) and the head of
the Golden Horn (no sharp point).

Independent checks (labels, not anchors): Mega Reuma lands ~130 m from central
Arnavutköy. Diplokionio is ~100 m from Beşiktaş. Fanari lands in Fener,
Epta Pyrgoi ~300 m from Yedikule, Elaiona Akra ~700 m from Zeytinburnu, and Tatavla in Kurtuluş.

## Overlaps

- `romi-anadolu-balkanlar` (the large Romi/Anadolu PSD, ingested in parallel) covers
  this area at a smaller scale. Its labels include `Κωνσταντινούπολη` and
  `İstanbul / Цариград` (city). Neither has the same name as this map's
  `Constantinople Κωνσταντινούπολη`, so de-duplication won't merge them, and
  both city labels will show at overlapping zooms. At that map's scale, few Romi labels
  should fall inside this ~22×12 km footprint, so the 10-label revision rule
  shouldn't fire. That hasn't been verified, because Romi wasn't georeferenced when this was written.
  Check the `↻`/`⇄` lines in the next `db:build`.

## Open questions

- **Bilingual labels** (Latin + Greek, English + Armenian) are kept as one string. Split?
- **Chalcedon Χαλκηδών** is placed in the bottom-right corner and lands at
  40.981, 29.082, about 5 km east of Kadıköy's historic centre. That's still inside
  today's Kadıköy district. Kept as drawn. Move it, or replace it with an `extraLabels` entry at Kadıköy?
- **Kosmidio** lands at the head of the Golden Horn, ~2 km north of Eyüp
  (the usual identification of Kosmidion). **Skoutario** sits ~1.5 km inland
  of Üsküdar's waterfront. Both are kept as drawn.
- **Hidden layer `PALATION ΠΑΛΆΤΙΟΝ`** (Balat) isn't imported because it's hidden in the PSD. Include it?
- **Title label kind**: `Constantinople Κωνσταντινούπολη` is `city`. Use `region` if
  it should draw as a large area label instead.
- The two `Βόσπορος` labels are both kept, one per stretch of the strait.

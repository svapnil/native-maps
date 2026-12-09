# Tsenacommacah–í·suwą huppeday

`data/sources/tsenacommacah-i-suwa-huppeday.json` · `sources/indigenous-place-names-2026-12-08/Tsenacommacah-í·suwą huppeday (16) (4) (5).psd`

- 15800×12500 px. It covers the Richmond area (top right, from about Doswell,
  37.85°N) south through Virginia's Southside into North Carolina: the Piedmont from
  Rutherfordton/Forest City and Charlotte east to the Triangle, plus the coastal
  plain to New Bern, the lower Neuse/Pamlico and the Bogue Sound coast. The south
  edge runs through Lumberton (about 34.6°N). The canvas is an irregular mosaic with
  large empty corners.
- Same construction as Tsenacommacah–Wobanaki: a hand-aligned mosaic of Google Maps
  screenshots with the same text styles. The Charlotte/foothills block (lower left)
  uses a darker green Google style, but it shares the same scale and alignment.
- 316 places: water 221, town 87, city 5, region 1, park 1, neighborhood 1.
  Skipped: 24 hidden, 21 empty, 3 stacked duplicates, 2 excluded (see below).
  No `joinToNearest`: see "Village" below.

## Styles → kinds

| Style | Count | Kind | Why |
|---|---|---|---|
| Roboto-Regular 16–18 px blue `[77,129,198]` (two clusters) | 212 | water | Same as Wobanaki. River labels (Kisapǫ́:namani: = Cape Fear, Í·suwą tirú· = Catawba, Konentcheneke = Roanoke, Lumbee, Weetock = White Oak, …). |
| Roboto-Regular 15–17 px blue `[77,129,198]` | 14 | water | New size cluster, not pre-filled. The crop shows small creek labels (Otasque, Cotehasky, Scarionteh) along streams, not settlements. |
| Roboto-Regular 24–26 px gray `[77,77,84]` | 87 | town | Same as Wobanaki. Includes 12 standalone `Village` labels and the dated/annotated names (`I·suwą́re (1567)`, `Donnaha Site (1000-1500ad)`, `Sissipahaw Town #1`, …), kept verbatim. |
| Roboto-Regular 29–31 px gray `[77,77,84]` | 1 | region | New cluster: `Arachuchi`, south of Charlotte by the Catawba River. It follows Wobanaki's large gray (≥27 px) = region convention, not a town tier. |
| Roboto black `[0,0,0]` 28–31 px (Regular and Medium) | 5 | city | Same as Wobanaki: Pakwacan (Richmond), Kaʔtéhraʔθ (Raleigh), Ajusher (Durham), Sų́ti·re· (Charlotte), Ucouhnerunt. |
| Roboto-Regular 24–26 px green `[15,77,15]` | 1 | park | `Jomeokee/ Chichilawichi-atlay` (Pilot Mountain), beside the park pin. |
| Roboto-Bold 19–21 px gray `[121,121,132]` caps | 1 | neighborhood | `FRIENDSHIP`, west of Garner/Raleigh. Same style as Wobanaki's neighborhoods. |

- `exclude: ["Kisapǫ́:na", "mani:"]`: one Cape Fear label near I-95 was split
  across two layers (`Kisapǫ́:na` + `mani:`). The 34 other `Kisapǫ́:namani:`
  labels on the same river already cover it, so both fragments are dropped.
- Non-text layers with label-like names are basemap screenshots
  (`Screenshot from …`, plus one tile around
  Rutherfordton/Shelby with no added text). Nothing was flattened, so there are no `extraLabels`.

## Georeferencing

No label sits on a modern town of the same name with a clear centre, so all 11
control points are explicit pixel anchors on highway crossings. Lat/lon is the
intersection of the two roads' OSM centrelines, and the pixel was read from 1:1
crops. They run from Doswell/Central Garage (VA) to Lumberton, and from Forest City
to Cape Carteret:

Doswell I-95 × VA-30, Central Garage US-360 × VA-30, Sandston I-295 × I-64,
South Hill I-85 × US-58, Rocky Mount I-95 × US-64, Benson I-95 × I-40,
Lumberton I-95 × NC-211, Cape Carteret NC-24 × NC-58, Statesville I-77 × I-40,
south Charlotte I-77 × I-485, Forest City US-74 × US-221.

**Residuals: 36–362 m** (median ≈ 140 m). A single Web-Mercator fit holds across
the whole mosaic, including the darker-styled Charlotte block. Scale ≈ 2912 px per
degree of longitude.

Independent checks (not control points):

- I-40 × US-52, Winston-Salem: predicted within 0.09 km of the OSM crossing.
- I-40 × US-15/501, Chapel Hill: within 0.3 km.
- Kaʔtéhraʔθ lands 0.4 km from central Raleigh, and Chatooka 1.4 km from downtown New Bern.
- Lumbee follows the Lumber River and Weetock the White Oak River to Swansboro.
- Pakwacan (3.6 km SE of downtown Richmond) and Ajusher (3.4 km NE of downtown
  Durham) are offset only as far as their labels sit from the city centres in the crop.

## Overlap with Tsenacommacah–Wobanaki

There's practically no geographic overlap. Wobanaki's southernmost place is at
38.11°N (Potomac/Northern Neck), and this map's top edge is about 37.85°N. Wobanaki's
anchors (Occoquan, Romancoke) are outside this map. One name appears in both,
`Kahtéhnu·ʔ`, but for different places: Katonah, NY in Wobanaki and a NC coastal-plain
site here, about 600 km apart. Distance-based de-dup keeps both, which is correct.
No same-place/different-spelling pairs were found.

## Open questions (defaults applied)

- **Standalone `Village` labels (12, mostly around Richmond/Hopewell):** they're
  unnamed village markers, not descriptors. Some sit right before a name (e.g.
  `Village` and then `Weanock`), so Wobanaki's `{name} Village` join would produce
  wrong names. Default: imported as towns named `Village`. Alternatives: add
  `"Village"` to `exclude`, or rename them per site.
- **`FRIENDSHIP`** reads like the modern community Friendship, NC (near Apex) in
  Google's neighborhood style, perhaps a basemap label the author kept. Default:
  imported as neighborhood, as in Wobanaki.
- **`Arachuchi`** is the only 30 px gray label. Default: `region` (Wobanaki's
  convention). It could instead be a major town.
- **`Pamlico`** (town style) sits in open water at the mouth of the Pamlico/Neuse.
  Default: town. It may mean the river/sound or the people.
- Spelling variants within this map: `Neyuherú·kęʔkì·nęʔ` (23) vs
  `Neyuherú·kęʔkì:nęʔ` (1), and `Í·suwą tirú·` vs `Í·suwą <Huppeday>`. Both are kept as
  written, and de-dup normalisation already treats `·`/`:` alike.
- Bilingual or annotated strings are kept whole (`<Ocanawahan> Ǫṭehoaka:`,
  `Jomeokee/ Chichilawichi-atlay`, `Wą́tiri· (after 1670, before 1700?)`).

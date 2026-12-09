# TurtleIsland Physical

`data/sources/turtleislandphysical.json` · `sources/indigenous-place-names-2026-12-08/TurtleIslandPhysical (318) (1).psd`

**Status: `skipImport`. The map is not Web Mercator** (see Georeferencing below).
It's extracted and classified, but left out of `places.sqlite` until the importer
supports a conic fit.

- 10000×6012 px, 164 MB. Shaded-relief physical basemap of all of Turtle Island:
  Chukotka and Hawai'i in the west, Greenland and Newfoundland in the east, Ellesmere
  in the north, and Central America, the Caribbean and northern Colombia/Venezuela
  in the south.
- The flattened `GreatTurtleIsland (62)…png` (21000×23500, no PSD) is a different
  file and isn't ingested.
- Overlaps the regional maps Myaamionki, Pvkvn Huere, Tsenacommacah–Wobanaki,
  Tsenacommacah-í·suwą and the Hawaiian islands. Once importable, this overview
  should have the *lowest* priority (oldest `added`) so the regional maps win in
  the overlaps. Its city and river labels are much coarser (≈1.2 km/px).
- 635 places: water 271, region 225, city 139 (including 7 `extraLabels`).
  Skipped: 92 hidden, 154 empty, 42 excluded (fragments, below).

## Styles → kinds

| Style | Count | Kind | Why |
|---|---|---|---|
| InriaSans-Italic blue `[70,162,250]`, 9–60 px | ≈286 | water | Rivers (curved along their courses), lakes, bays and seas: Wînipekw (Hudson Bay), Ungava kangiqluq, Anishinaabewi-gichigami (Lake Superior), Āyōllohco Mēxihco (Gulf of Mexico). |
| Inika black, 9–21 px | ≈143 | city | Settlements with red dots: Gakaabikaang (Minneapolis), Totaunt (Boston), Tkarón:to, Avan (Havana), Jo' (Mérida). Size depends on how many alternative names are stacked, not on rank, so there's one tier. On a continent overview these are the selected major settlements. A few small villages (Utqiagvik, Kiŋigin/Wales) are also `city`. |
| Roboto-Italic black, 6–401 px | ≈220 | region | Nations and homelands (NUNAVUT, DENENDEH, MVSKOKE OKLV, HAUDENOSAUNEEGA), islands (HAWAI'I, MAUI, KUBANASKAN), and physical features: mountain ranges such as DZULHTI (the Rockies, set along the range) and the Appalachian labels. **There's no `mountain` kind, so mountain ranges are `region`.** |
| DejaVuSans-Oblique black, 14–18 px | 3 | region | The same italic-black style; the font falls back to DejaVu for glyphs such as Ɂ (Wáik'a, Ktotonuk, ɁÍVILUQALETEM). |

Many multi-name labels are separate layers per name, and each ends in `/` (for
example `Kuukpak/` and `Yukon Njik/`). Each becomes its own row, and the trailing
slash is kept as authored.

### Fragments fixed (`exclude` + `extraLabels`)

- The Aleutian arc label is 12 single-letter layers `T A N A M U N A N G A A`.
  The letters are excluded and one region `TANAMUNANGAA` is added at mid-arc.
- The author drew **ə** as a rotated `e` layer laid into a gap. Four names are
  rebuilt from crops: Mahikanihtək (Hudson), Si:skəwáhənē (Susquehanna),
  Mənaonkí:həla (Monongahela) and Uvelen/Uləq.
- `Íŋyaŋ Okábleca Othúŋwahe` → `Íŋyaŋ Okábleča Othúŋwahe` (separate `ˇ` layer);
  `H` + `a` + `ñapakwa/` → `Hañapakwa/`.
- Excluded as stray pieces: `ˇ`, `ˆ` (separate diacritic layers), and `h`, `n`,
  `Xe`, `Paul`.

## Georeferencing: not Web Mercator

Nine explicit pixel anchors on sharp coastline features, found with crops:
Cape Sable FL (7205,4280), Cabo San Lucas (4919,5112), Cabo Catoche (6875,4785),
Ka Lae HI (935,4915), Cape Dezhnev (2045,590), Cape Bauld NL (7474,1322), the
south shore of Lake Michigan (6190,3082), Point Barrow (2770,328) and the Columbia
mouth (3800,3047). The basemap is soft at full resolution, so each is good to
about ±5–10 px (≈6–12 km). That's far below the errors below.

Residuals of the Web-Mercator fit (`ingest -- check`):

| Region | Anchor | Residual |
|---|---|---|
| Interior / mid-latitude | Lake Michigan S, Columbia mouth | 341, 403 km |
| Arctic | Point Barrow, Cape Dezhnev | 660, 627 km |
| South | Cabo San Lucas, Cape Sable, Cabo Catoche | 698, 781, 789 km |
| Far east / far west | Cape Bauld, Ka Lae | 1324, 1878 km |

The pattern is systematic: errors grow with distance from the map's centre. The
longitude scale depends on latitude. Between Florida and Baja (~24°N) it's
≈80 px per degree of longitude, but Florida → Newfoundland spans 25.6° of
longitude in only 256 px, so the meridians converge northward. Hawai'i's
Big Island is drawn tilted (north tip east of the south tip, the reverse of
reality). Allowing a rotation doesn't help: Mercator + rotation still leaves
150–1350 px.

A Lambert-conformal-conic-style fit with a similarity transform (grid search:
central meridian ≈ −100°, standard parallels ≈ 20°/55°, ~12° rotation,
≈1.18 km/px) fits the same 9 anchors to 6–24 px. Independent checks against
that conic fit: the Havana, Mérida, Boston and Utqiagvik labels sit 20–56 px from
their cities, and Chicago, Minneapolis, Edmonton and NYC sit 75–115 px away
(long multi-name labels centred beside the dot). Under the Mercator fit the same
cities land 360–835 km off. The exact projection is unknown and could be
Lambert azimuthal or Albers. A conic/azimuthal georeferencer, or a
polynomial/TPS fit with dense anchors, would be needed. No anchors were added to
force a Mercator fit.

## Open questions

- **Projection:** import needs a non-Mercator fit in `scripts/import-labels.mjs`
  (tooling gap, not patched). Until then the map stays `skipImport`.
- Inika settlements are all `city`. Should the smaller villages (Utqiagvik, Kiŋigin)
  be `town`? There's no style difference to split them on.
- Mountain ranges are `region` (no `mountain` kind).
- `TANAMUNANGAA`: the letters are evenly spaced, so a word break (e.g. "Tanam
  Unangaa") can't be read from the map. It's kept as one word.
- Lakota/Dakota carons set as separate layers (likely ȟ in Heȟáka, Ȟe Sápa,
  Pȟaŋkéska, HEYÚŠKIŠKA area) were excluded, so those names may lack a diacritic.
  Only Okábleča was rebuilt.
- `‘A bah` and `besh` (Southwest, ~5500,3410) may be one name split over two
  layers. They're kept as authored.
- `Paul` (blue, 4375,4210), `Xe` and `n` were excluded as unexplained fragments.
- The non-text layer `WÔBANAKI` (zero bounds) is ignored; the text version exists.
- Labels reach beyond Turtle Island (northern Colombia/Venezuela, e.g. Yuma/Magdalena)
  and Greenland. They're kept.

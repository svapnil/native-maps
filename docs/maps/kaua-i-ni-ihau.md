# Kauaʻi–Niʻihau

`data/sources/kaua-i-ni-ihau.json` · `sources/indigenous-place-names-2026-12-08/Kaua_i-Ni_ihau (7) (1).psd`

- 6300×3200 px, about 18.5 m/px. It covers Kauaʻi, Niʻihau and Lehua, with Hawaiian names.
  The basemap is a mosaic of 14 Google Maps screenshots. Niʻihau comes from separate 2024
  screenshots, but it fits the same Web-Mercator transform as Kauaʻi.
- 117 text layers → 112 places. Skipped: 5 empty multi-run layers (the `?` cluster in
  `psd:inspect`), none hidden. By kind: town 56, water 51, region 3, park 2.
- **Diacritics:** kahakō come through intact (Līhuʻe, Hanapēpē, Māhāʻulepū). ʻOkina are mostly
  U+02BB `ʻ`. Seventeen water labels use U+2018 `‘` instead: Wai‘alae, Waikō‘ula,
  Wailāwa‘i, Waikamo‘oloa, Waihule‘ia and Loko Halāli‘i. They are kept exactly as in the PSD.
- The 14 "non-text layers with label-like names" warnings are the basemap screenshots, plus one
  screenshot-sized layer called `ane`. None of them is flattened text.

## Style → kind

| Style | Count | Kind | Why |
|---|---|---|---|
| Roboto-Regular 16 px `[77,77,84]` | 52 | town | Towns and villages (Līhuʻe, Kapaʻa, Waimea). This style also labels Nā Pali valleys and inland areas (see open questions). |
| DejaVuSans 16 px `[77,77,84]` | 4 | town | Same style as above. Names that start with ʻokina (ʻAnini, ʻEleʻele, ʻŌmaʻo, ʻAliomanu) fell back to DejaVuSans. |
| Roboto-Regular 12 px `[77,129,198]` | 51 | water | Blue stream labels along the rivers, plus three loko (ponds) on Niʻihau. |
| Roboto-Italic 20 px `[77,77,84]` | 3 | region | Island names: Kauaʻi, Niʻihau, Lehua. |
| Roboto-Regular 16–17 px `[15,77,15]` | 2 | park | Kawaikini (summit) and Kilohana (crater). The Tsenacommacah map put dark-green mountain names under `park` too. |

## Control points

There are 11 control points: 8 Kauaʻi towns, plus Puʻuwai, Lehua island and the
Kawaihoa Point cape on Niʻihau, set by pixel at the south tip. Coordinates come from OSM or
Wikipedia. Residuals run from 0.27 to 1.84 km, median ≈ 0.6 km. They show no directional
trend. The largest are Kapaʻa (1.8 km; the label sits north of the OSM node) and
Hāʻena (1.6 km). `Hanalei` couldn't be used because the river label has the same name.

Independent checks (not anchors), with distances from OSM/Wikipedia:
- Waimea 1.2 km, Poʻipū 1.0, Wainiha 1.0, Kalāheo 0.7, Hanamāʻulu 0.9, Nāwiliwili 0.9.
- ʻEleʻele 1.0, Kaumakani 0.5, Lāwaʻi 0.5, Puhi 1.0, Kalihiwai 1.0.
- Kawaikini 1.3 (the label sits right of the summit pin).
- Polihale is 2.75 km off, but its reference is the coordinate for the whole state park.

## Open questions

- The gray town style also labels places with no settlement dot. That covers Nā Pali
  valleys and beaches (Kalalau, Honopū, Hanakoa, Pōhakuao, Polihale) and inland areas (Mokihina,
  Mokuone). Style can't separate them, so they stay `town`. Should any become `region`,
  `neighborhood` or `park`?
- Should the ʻokina be normalized to U+02BB? Seventeen water labels use U+2018 `‘` instead. They are
  kept as written, so a search for "Waiʻalae" won't match "Wai‘alae".

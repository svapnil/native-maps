# Oʻahu

`data/sources/oahu.json` · `sources/indigenous-place-names-2026-12-08/O_ahu (7) (6) (2) (3) (3) (copy).psd`

- 5000×4000 px. Covers the whole island of Oʻahu with Hawaiian names. The basemap
  is a mosaic of 11 Google Maps screenshots (Dec 2023), placed by hand.
- 270 text layers → 247 places. Skipped: 7 hidden, 15 empty, 1 stacked duplicate.
  By kind: town 115, water 107, park 13, region 11, city 1.
- Diacritics come through intact: 82 labels have kahakō, and 59 use the proper
  ʻokina (U+02BB). However, 14 labels use a left single quote ‘ (U+2018) in its place.
  They are mostly on the Koʻolauloa / North Shore coast: Hau‘ula, Lā‘ie, Ka‘a‘awa, Punalu‘u (town and stream),
  Hale‘aha, Kaipapa‘u, Pahipahi‘ālua, Waiale‘e, ‘Ō‘io‘ō, Mokoli‘i, and the streams
  Moli‘i, Waipunalu‘u and Waika‘a‘awa. They are stored as written.

## Style → kind

| Style | Count | Kind | Why |
|---|---|---|---|
| Roboto-Regular 11–13 px blue `[77,129,198]` | 107 | water | Streams, which are repeated along their courses (Kīpapa ×6, Waihelemano ×7), plus Hanauma (bay), Loko Kuapā (fishpond), Kaʻelepulu (pond) and Wai Momi (Pearl Harbor) |
| Roboto-Regular 15–17 px gray `[77,77,84]` | 106 | town | Settlements and ahupuaʻa/districts at the Google town dots (Kailua, Kāneʻohe, Haleʻiwa…) |
| DejaVuSans 15–17 px gray | 7 | town | The same style as above. The font falls back because the name starts with ʻokina (ʻAiea, ʻEwa, ʻĀhuimanu) |
| Roboto-Regular 15–17 px black `[0,0,0]` | 3 | town | Kaupō, Kahana, Mālaekahana. They are the same size as the gray towns and the crops show ordinary town positions, so the black looks accidental |
| Roboto-Medium 19–21 px black | 1 | city | Honolulu |
| Roboto-Italic 19–21 px gray | 1 | region | Oʻahu, the island name in the centre |
| Roboto-Italic 15–17 px gray | 10 | region | Islets offshore: Mokuʻumeʻume (Ford Island), Kamokuʻākulikuli (Sand Island), Mānana (Rabbit Island), Kāohikaipu, Mokuola, Mokumanu, Mokunui, Mokuiki, Mokoliʻi, plus Paikō (lagoon/peninsula, Kuliʻouʻou) |
| Roboto-Regular / DejaVuSans 15–18 px green `[15,77,15]` | 13 | park | Peaks and craters at Google's green mountain pins (Lēʻahi, Pūowaina, Kaʻala, Olomana, Kōnāhuanui, ʻIhiʻihelauākea…) and Kawainui marsh. Green means park, and there is no mountain kind |

The non-text layers are basemap screenshots, a few blue water patches and
dots (`Layer 6 copy…`). Nothing in them looks like flattened text.

## Georeferencing

12 control points: 4 cape tips picked from pixels (Kaʻena, Kahuku, Makapuʻu, Mōkapu)
and 8 town labels (Haleʻiwa, Kahuku, Hauʻula, Kailua, Waiʻanae, Nānākuli,
Waipahu, Kapolei). All coordinates are OpenStreetMap `natural=cape` / `place` nodes.
Residuals are 54 m–1.06 km, median about 0.3 km. The cape tips are all under 350 m. There's no
directional trend, so a single Web-Mercator fit holds despite the mosaic.
I dropped Waimānalo because the name matches both a town and a stream label.

Independent checks, comparing scratch db positions with OSM nodes or known positions:
Lāʻie 0.3 km, Waialua 0.3 km, Mokulēʻia 0.3 km, Waikīkī 0.5 km, Mililani 0.7 km,
Kaʻala peak 0.6 km, Wahiawā 1.1 km, Honolulu 1.1 km, Kāneʻohe 1.5 km.
Mānana and Mokumanu land on their islets, Rabbit Island and the islet off Mōkapu.

## Open questions

- Should the 14 names with ‘ (U+2018) be normalised to ʻokina (U+02BB)? They're stored
  as written.
- Islets are classed as `region`, which draws them as large labels. A smaller kind
  could suit them better. Paikō may be the lagoon rather than land.
- Peaks and craters are classed as `park`, since the app has no mountain kind.
- Kaupō, Kahana and Mālaekahana are in black rather than gray. I treated them as towns.
  They may have been meant to stand out.
- "Pali o Nuʻuanu" (the Nuʻuanu Pali pass) is in the town style, so it's a `town`.

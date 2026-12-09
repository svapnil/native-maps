# Sherqiy Türkistan – Kəšīr – Panjāb – Bö

`data/sources/sherqiy-turkistan-k-sir-panjab-bo.json` · `sources/indigenous-place-names-2026-12-08/Sherqiy Türkistan - Kəšīr - Panjāb - Bö (7) (5) (0) (2).psd`

- 3000×2300 px, about 91 px per degree of longitude (≈ 0.95 km/px at 40° N).
  It covers East Turkestan (Xinjiang), western Gansu and the Qaidam edge,
  Gilgit-Baltistan, Kashmir, Ladakh and Punjab (Pakistan and India), plus a strip of
  western Tibet (Ngari). Placed labels run from 30.0° N to 48.2° N and from 72.5° E to 101.0° E.
- The basemap is a mosaic of Google Maps screenshots. The basemap's own raster labels
  (Kazakh, Mongolian and Chinese names, national parks) aren't imported. The
  older flattened export `Sherqiy Türkistan - Kəšīr - Panjāb (7) (4).png` wasn't used.
- 240 text layers → 215 places. Skipped: 22 empty, 1 hidden, 1 stacked duplicate
  (`ཤི༌གར།`), 1 ignored (a stray `ˇ` next to Jiuquan).
  By kind: town 184, city 28, water 2, region 1.

## Style → kind

All text is dark gray `[32,33,36]` unless noted.

| Style | Kind | Why |
|---|---|---|
| Roboto-Regular 12 px (151), e.g. `Artush ئاتۇش`, `Turpan تۇرپان` | town | Base settlement tier, with a dot. Mostly bilingual Latin plus Uyghur Arabic script, with a few Tibetan, Chinese or Mongolian Cyrillic second halves. |
| NotoSansArabic-Regular 12 px (15), Gurmukhi-Regular 12 px (11), NotoSansTibetan 12 px (5), DejaVuSans 12 px (3, Shahmukhi) | town | The same town tier in other scripts. In Kashmir and Punjab, each script is a separate layer stacked under the Latin label. |
| Roboto-Medium 13 px (12), e.g. `Aqsu ئاقسۇ`, `Xoten خوتەن`, `Ürümchi`, `Sirīnagar`, `Spu hreng` | city | Larger tier: prefecture-level and regional centres. |
| Roboto-Medium 13 px **black** `[0,0,0]` (`Korla كورلا`) | city | The same tier, with a slightly different colour. |
| NotoSansArabic-Regular **13 px** (`سِریٖنَگَر`, Srinagar in Kashmiri) | city | Matches the size of its Latin partner `Sirīnagar`. This rule sits first and is limited to 12.6–13.4 px so it doesn't catch the 12 px town tier. |
| Roboto-Medium 16 px (6), Gurmukhi-Medium 16 px (5), NotoSansArabic-Medium 16 px (5) | city | Largest tier: Qeshqer, Rawalpindi, Lahore, Gujranwala, Faisalabad, Ludhiana in each script. |
| Roboto-Regular 13 px blue `[32,96,192]` | water | `Sayram köli`, `Baghrash köli` (lakes). |
| Roboto-Regular 15 px green `[60,144,83]` | region | `Aqsay Çöl` (Aksai Chin). It's an area name, not a park, despite the green. |
| DejaVuSans 13 px `ˇ` | ignore | A stray caron, not a place. This rule also sits first, limited to 12.6–13.4 px. |

## Georeferencing

The user placed their own `town dot` layers (5 px circles) beside most of the Xinjiang
labels. Labels sit 16–20 px (about 15–20 km) above or below their dots. That's
why the control points are **explicit pixels on the dots**, not label names. For
Kashmir and Punjab, the points are Google's own town dots, read from 3× crops.
Two of them match the user's small dot layers `Layer 276` (Anantnag) and `Layer 331` (Rawalpindi).

There are 16 control points, spread from Burqin (NE Altay) and Toli (N) to Barkol and
Dunhuang (E), Tashkurgan and Wuqia (W), Sopore, Kargil and Leh (Kashmir/Ladakh), and
Bathinda and Patiala (S). Residuals are **0.07–1.8 km**, median ≈ 0.8 km. The
x and y scales agree (91.1 vs 91.2 px/°), and nothing drifts across the
mosaic tiles, so a single north-up Web-Mercator fit holds.

Dropped while choosing: Skardu (8 km off; the dot I read was probably wrong) and
Shanshan/Pichan (4 km; unsure of its coordinates). Lahore, Rawalpindi and Faisalabad
were 3.5–3.8 km off as big-city dots, so smaller towns were used instead.

Independent checks (not control points):
- Lake Manasarovar and Rakshastal in the newest tile (Screenshot 2026-08-29,
  south edge) fall within about 3 px (≈ 3 km) of where the fit predicts them.
- Zhangye and Jiuquan (Google raster labels, east of the last anchor) fall within about 2 px in x.
- The lake labels land on their lakes: `Sayram köli` at 44.59 N, 81.14 E; `Baghrash köli` at 41.95 N, 87.05 E.
- The city labels Qeshqer, Xoten, Ürümchi, Qumul, Altay, Korla and Ghulja land 12–23 km
  due N or S of the real city. That's the label-to-dot offset in this map,
  as expected.

## Overlaps

- The southern edge is about 30° N (Punjab, Ngari). It shouldn't overlap with the
  Gōṇḍwāna map of central India.
- The far west (Gilgit, Tashkurgan, Ulughchat) borders any future Pamir or Central
  Asia map, and the far east (Gansu, Qaidam) any future Amdo or Mongolia map.

## Open questions

- **Separate labels in several scripts** (Kashmir/Punjab/Baltistan/Ladakh): each place is
  stored once per script, e.g. `Lahore`, `لہور` and `ਲਹੌਰ` as three places a few
  px apart. Default: keep all. Should only the Latin one be shown, or should they be merged?
- **Bilingual one-layer labels** (`Turpan تۇرپان`) are kept as one string (default).
- `Dūnhuáng 玉門關`: the Chinese reads *Yùménguān* (Jade Gate), not 敦煌 (Dunhuang).
  It looks like a copy-paste slip in the source. Imported as is.
- The Mongolian-Cyrillic labels in Gansu and Inner Mongolia (`Teliikhev Тэлийхэв`,
  `Maznshin Balgas`, `Daan Tsan Van Balgas`) are classed as `town`. *Balgas* means
  ruins, so they may be historic sites rather than settlements.
- The `southwest colonial` / `northeast colonial` and `southwest blank` /
  `northeast blank` raster layers are basemap variants. Nothing from them is imported.
- Nothing lies east of Dunhuang (x > 2080 px, up to 101° E) to anchor it. Its accuracy
  rests on extrapolation, which the Zhangye/Jiuquan check supports.

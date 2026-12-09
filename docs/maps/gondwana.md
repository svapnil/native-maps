# Gōṇḍwāna

`data/sources/gondwana.json` · `sources/indigenous-place-names-2026-12-08/Gōṇḍwāna (1).psd`

- 2000×2000 px. The basemap is four Google Maps screenshots from 2025-10-11,
  stacked as two overlapping pairs: the top pair covers about y 192–991 and the
  bottom pair about y 955–1750. Coverage is central India, about 17.8–25.7°N and
  75.9–84.2°E: Jhansi, Allahabad and Varanasi in the north; Indore and Latur in
  the west; Warangal and Vizianagaram in the south; and Ambikapur and
  Srikakulam in the east.
- **This map is at an early stage.** Only 4 text layers sit on top of the
  screenshots, so 4 places are imported: city 1, town 3. Every other name visible
  in the image is Google's own flattened basemap text and isn't imported.
- The screenshot layers are flagged as "label-like names" because they are called
  `Screenshot from …`. They are basemap rasters, not flattened labels, so nothing
  goes into `extraLabels`.

## Style → kind

| Style | Count | Kind | Reason |
|---|---|---|---|
| Roboto-Medium 17–19 px `[32,33,36]` | 1 (Nāgapura) | city | Larger tier of the only colour, on Nagpur's dot |
| Roboto-Medium 14–16 px `[32,33,36]` | 2 (Sindivāḍa, Allahabad) | town | Smaller tier. Sindivāḍa = Chhindwara, a district town. Allahabad is a major city but uses the small tier, so the map's own hierarchy is followed |
| NotoSansDevanagari-Medium 14–16 px `[32,33,36]` | 1 (अल्लाहाबाद) | town | The same Allahabad label in Devanagari, set directly under the Latin one |

The styles copy Google's label styling exactly: Roboto Medium, Google's label
colour, and the Latin/Devanagari stacking.

## Georeferencing

- No user label can serve as an anchor: there are only 4, three of them
  clustered. Instead there are 13 explicit pixel control points on Google's own
  town dots. Each centre was read from an 8× upscaled crop with a 10 px grid, to
  within about 0.5 px. That is about 0.3 km, at a scale of about 0.57 km/px.
- Top pair: Jhansi, Varanasi, Rewa, Bhopal, Korba, Ambikapur. Bottom pair: Akola,
  Raipur, Adilabad, Latur, Karimnagar, Warangal, Vizianagaram.
- Residuals are 0.06–1.45 km, with a median of about 0.35 km. Adilabad
  (1.45 km) and Ambikapur (1.2 km) are the largest. There's no directional trend,
  and both screenshot pairs fit one Web-Mercator transform, so the mosaic is
  aligned.
- Dropped: Jabalpur (5.0 km) and Prayagraj (3.1 km). In both cases the
  coordinates I remembered were off, not the map. The fit puts Jabalpur's dot at
  23.168, 79.938 and Prayagraj's at 25.467, 81.855, both consistent with their
  published city coordinates.
- Independent checks, using the basemap dots under the user's labels: Nagpur's
  dot (677, 1101) projects 0.49 km from Nagpur, and Chhindwara's dot (650, 923)
  0.51 km from Chhindwara.

## Open questions

- **Label offset.** Places are positioned at the label text's centre, as in
  every other map. Here the text sits to the right of Google's dots, so at this
  scale Nāgapura lands about 26 km east of Nagpur, Sindivāḍa about 22 km east of
  Chhindwara, and Allahabad about 21 km east of Prayagraj. If that's too far,
  `exclude` the labels and re-add them as `extraLabels` at the dot pixels
  above, with Allahabad's dot at about (1181, 244).
- **Allahabad / अल्लाहाबाद.** These look like a copy of Google's own label, kept
  as a style template, rather than an Indigenous or Gondi name. The default for
  a place labelled in two scripts is to keep both, so they're imported as two
  `town` rows. Set them to `exclude` if they're placeholders.
- **Overlap.** The north edge is about 25.7°N, just south of the Ganga plain. An
  overlap with `sherqiy-turkistan-k-sir-panjab-bo` is unlikely unless that map
  reaches south to around Jhansi or Varanasi.
- When more Gondi names are added to the PSD, re-run `ingest -- check gondwana`.
  The pixel control points stay valid as long as the screenshot layers don't move.

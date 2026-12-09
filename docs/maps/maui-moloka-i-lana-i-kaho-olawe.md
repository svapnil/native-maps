# Maui–Molokaʻi–Lānaʻi–Kahoʻolawe

`data/sources/maui-moloka-i-lana-i-kaho-olawe.json` · `sources/indigenous-place-names-2026-12-08/Maui-Moloka_i-Lāna_i-Kaho_olawe (4) (3).psd`

- 8000×6000 px. It covers Maui Nui: Molokaʻi, Lānaʻi, Maui and Kahoʻolawe.
  The basemap is a Google Maps–style mosaic of screenshots (layers named
  `Screenshot from 2023-12-18 …`; a few other non-text layers with working names are
  pieces of the same mosaic, at screenshot size).
- 238 places. Skipped: 4 hidden, 8 empty (the `?`-font cluster), 1 stacked duplicate.
  By kind: town 227, region 4, park 4, water 3.
- Most labels are Hawaiian land-division (ahupuaʻa) and village names, set in one
  style. Several names recur at different places (Pālāʻau ×3, Hoʻolehua ×2,
  ʻĪloli ×2, Kahanui ×2, Kuhua ×2, Honokōwai ×2, Kawela on Molokaʻi and Maui).
  These are separate labels in the PSD and are kept as they are.
- ʻOkina and kahakō come through intact. All macron vowels (ā ē ī ō ū, Ī, Ō) are
  precomposed. The ʻokina is inconsistent in the source, though: 80 uses of the
  correct U+02BB ʻ and 25 uses of U+2018 ‘ (e.g. `Hoʻolehua` and `Ho‘olehua`,
  `Pālāʻau` and `Pālā‘au`). They are kept as in the PSD.

## Style → kind

| Style | Count | Kind | Why |
|---|---|---|---|
| Roboto-Regular 16 px `[77,77,84]` | 220 | town | The only settlement/land-division tier: Kahului, Lāhainā, Hāna, Kaunakakai and ahupuaʻa names. With one tier, it's `town`. |
| DejaVuSans 16 px `[77,77,84]` | 8 | town | The same labels, but for names starting with ʻ or Ō (ʻUalapuʻe, ʻŌpana), which fell back to DejaVu. |
| Roboto-Italic 20 px `[77,77,84]` | 4 | region | Island names: Molokaʻi, Lānaʻi, Maui, Kahoʻolawe. |
| Roboto-Regular 16.6 px `[15,77,15]` | 4 | park | Mountain peaks with a green peak marker (Puʻukukui, Haleakalā, Puʻunianiau, Hanakauhi). No `peak` kind exists. Green natural features → `park` (see open questions). |
| Roboto-Regular 12 px `[77,129,198]` | 3 | water | Waimoaʻula stream, labelled three times along its course on E Molokaʻi. |

## Control points

12 points: 4 on Molokaʻi, 2 on Lānaʻi, 1 on Kahoʻolawe and 5 on Maui. Residuals
are 0.08–1.9 km, median ≈ 0.5 km, with no directional trend. A single north-up
Web-Mercator fit holds across all four islands.

- Labels: Maunaloa, Kalaupapa, Kaunakakai, Hālawa, Lāhainā, Kahului, Kīhei, Makawao, Hāna.
- Pixel features (no usable town label): Lānaʻi City street grid,
  Lānaʻi Airport runway, and Kealaikahiki Point (W tip of Kahoʻolawe). The
  `Lānaʻi` label is the island name, set on top of Lānaʻi City, so it wasn't used.
- Kīhei has the largest residual (1.9 km): it's a long town and the label sits south of its centroid.
- Dropped: Māʻalaea (2.7 km). The reference coordinate was the CDP centroid, but the
  label marks the harbour. The fit puts it at 20.794, −156.514, which is the harbour.

Independent checks (not control points): Puʻukukui label lands ≈0.6 km from the
summit, which is the label-to-marker offset. Kapalua is ≈0.3 km from Kapalua Bay,
Kualapuʻu ≈0.5 km from the village, Pukalani ≈1 km from the CDP point, and
Keʻanae lands on the peninsula.

## Open questions

- Peaks (Puʻukukui, Haleakalā, Puʻunianiau, Hanakauhi) are `park` because no
  `peak`/`mountain` kind exists. Should they be `region`, or `ignore`?
- Should U+2018 ‘ be normalised to the ʻokina U+02BB? It's left as in the PSD,
  so a search for `Hoʻolehua` won't match `Ho‘olehua`.
- Ahupuaʻa (land divisions) and villages share one style, so all of them are
  `town`. There's no way to split them by style.

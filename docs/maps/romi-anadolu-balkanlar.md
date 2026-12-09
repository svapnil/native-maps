# Romi (Ρώμη) – Kurdistan – Caucasus – Ukraina – Tatarstan – Anadolu ve Balkanlar

`data/sources/romi-anadolu-balkanlar.json` · `sources/indigenous-place-names-2026-12-08/Romi(Ρώμη)-Kurdistan-Caucasus-Ukraina-Tatarstan- Anadolu ve Balkanlar Türkçesi (10) (10) (1).psd`

- 8680×8210 px (168 MB). The image is an irregular mosaic of Google Maps screenshots
  stretching from eastern Algeria and Tunisia through Libya, Egypt (Nile up to Edfu),
  the Levant, Cyprus, Greece/the Aegean and the southern Balkans (Albania, Kosovo,
  Sandžak, North Macedonia, Thessaly, plus București), all of Anatolia, the Caucasus,
  Kurdistan, northern Iran (Gilan, Mazandaran, Tehran), Crimea, Ukraine east of
  Kyiv, and the Don/Volga basins north to Tver, Moscow, Kazan and Mari El.
- Labels are in many scripts: Latin (Turkish, Kurdish, Albanian, Crimean Tatar,
  Tatar, Chuvash/Mari romanisations, Berber), Greek, Cyrillic (Ukrainian,
  Belarusian, Adyghe/Kabardian, Avar, Lezgian, Chechen, Kalmyk, Chuvash, Mari…),
  Armenian, Georgian, Syriac, Arabic/Persian/Kurdish/Gilaki, Hebrew (Yiddish),
  Coptic, Tifinagh, and Caucasian Albanian (`Vartašen 𐕛𐔰𐕙𐔸𐔰𐕐𐔴𐕎`).
- Extraction: 1834 places. Skipped: 35 hidden, 71 empty, 5 excluded, 8 stacked
  duplicates. One split label was joined: `Azaq` + `Deñizi` → `Azaq Deñizi`
  (Sea of Azov in Crimean Tatar).
  By kind: town 1465, city 261, water 99, park 5, region 4.

## Label styles → kinds

| Style | Count | Kind | Why |
|---|---|---|---|
| Roboto-Regular 12 px black | 1409 | town | The base tier. Most labels are one-string bilingual/trilingual (`Edirne / Одрин Αδριανούπολη`, `Thoania Θωανία`); some places have one layer per script stacked above each other (`Rožaje` / `Rozhajë`). Both forms kept as extracted. Includes a few islands (`Λέσβος`, `Χίος`, `Κρήτη`), which this style doesn't separate. |
| Roboto-Medium 13 px black | 166 | city | Same colour, bolder tier: provincial centres (Garin/Erzurum, Trapezounta, Kherson, Penza, Batumi). |
| Roboto-Medium 12 px / 15 px black | 6 + 1 | city | The same bold style at slightly smaller/larger size (Malatia, Maraş, Bandırma, Reqqe). |
| Roboto-Medium 18 px black | 55 | city | Largest tier: major cities and capitals (Ankara, Κωνσταντινούπολη, Tiranë, Kazan/Казан, Акъяр/Sevastopol), usually one layer per script. |
| NotoSansHebrew-Medium 18 / 13 px | 9 + 4 | city | Yiddish names of Ukrainian cities (אדעס, קיעוו, אומאן) placed beside the Ukrainian label of the same city. Kept both. |
| NotoSansArabic-Medium 18 / 13 px, NotoSansArmenian-Medium 13 px | 3 + 2 + 5 | city | Tabriz, Tehran, Raqqa, Zanjan, Rafah, Qazvin, Amol (the "Armenian" font cluster is Persian and Latin text). |
| NotoSansCoptic-Regular 18 px | 10 | city | Rakoti/Ⲣⲁⲕⲟϯ (Alexandria), Tikešrōmi/Ϯⲕⲉϣⲣⲱⲙⲓ (on Cairo's dot here), Tunes, Ṭrables, S-Fa-Ekez (Sfax) with their Tifinagh versions. |
| NotoSansCoptic-Regular 12 px, DejaVuSans 12 px, NotoSansArabic-Regular 12 px, NotoSansSyriac 12 px, NotoSansArmenian-Regular 12 px (black) | 26 + 16 + 10 + 4 + 2 | town | The base tier set in fallback fonts for Coptic, Berber/Tifinagh, Gilaki, Syriac and Armenian text. |
| DejaVuSans 13 px black | 1 | city | `Ɛennaba ⵄⴻⵏⵏⴰⴱⴰ` (Annaba), a step above the town tier. |
| Roboto-Italic 12 px black | 3 | region | Islands: Imvros, Chios, Kalolimnos. |
| Dark blue `[16,77,170]` (all fonts) | 88 | water | Seas, lakes and rivers: Εύξεινος Πόντος…, Προποντίδα, Gola Wanê…, Дніпро ×7, Идел, Ока, Тын/Дон. |
| Light blue `[77,129,198]` (all fonts) | 11 | water | Nile (Ⲫⲓⲁⲣⲟ ×4), Euphrates/Tigris in Syriac and Latin, two Anatolian lakes in Greek. |
| Green `[15,77,15]` | 5 | park | Mountains and highlands: Ararat, Elbrus (`Iуащхьэмахо იალბუზი`), Baca, Ṭūr ʿAḇdīn, Ṭuro d'Shingar. Same treatment as the green mountain labels in Tsenacommacah–Wobanaki. |

Manual overrides:
- `Mığon` (Mughan plain) is in the green mountain style but names a lowland
  plain, so it's excluded and re-added under `extraLabels` as `region` at its layer centre.
- Excluded as stray glyphs: `a`, `р`, `ˇ`, `ი` (single characters with no place
  next to them in the crop).

Not imported: 116 non-text layers. Almost all are the `Screenshot from …` basemap
tiles. Named ones like `kipros` and `tolışistan`
look like region fills or pasted Google tiles (the `kipros` tile carries
Google's own `Cyprus Κύπρος` label, not the author's), so nothing was added from them.

## Georeferencing

22 label anchors spread over the whole mosaic: Ghat, Ghadames, Touggourt,
Ghardimaou, Zuwara (Maghreb/Libya); Novi Pazar (Balkans); Datça, Kemer, Kars
(Anatolia); Edfu (`Tvō`), Tartus, Baneh, Amol (south/east); Batumi, Kizlyar,
Astrakhan, Elista, Yalta; Uman, Sevsk, Tver (`Tihveri`), Yoshkar-Ola (north).

- Fitted scale 182.05 px per degree of longitude (Google zoom ≈ 7.8). The
  Mercator y scale gives 10430.7 px per unit against 10430.5 expected from the
  x scale, so the image is square, north-up Web Mercator.
- Residuals 0.1–4.2 km, median ≈ 1.6 km. East–west residuals are ≤ 1.6 km
  everywhere from 6°E to 52°E. The rest is north–south, from labels sitting above or below their
  dots (1 px ≈ 0.4–0.5 km here). There's no drift across the extent, so the screenshots are
  well aligned.
- Dropped from a first pass because the label sits far from its dot
  (the fit put the dot itself within a few px): Finike (15 km), Tikrit (15 km,
  the author's label is 30 px above Google's), Khachmaz (15 km), Chalus (12 km),
  Taba (11 km), Preveza (7 km), Podgorica (5.6 km).
- Independent checks (not anchors): Haifa 0.5 km, Van 0.4 km, Bodrum 0.3 km,
  Silêmanî 0.9 km, Sabha 1.0 km, Mitilini 1.1 km, Rasht 1.7 km. Big-city labels
  land 3–11 km from the centre because they sit above the dot (Ankara/Yerevan/Kazan 3.3–3.5 km,
  Tunes 6 km, Yiddish קיעוו 11 km north of Kyiv). The 7 `Дніпро` labels follow the Dnieper from
  Kyiv to Kakhovka.
- Expect individual labels to be off by up to about 10–15 km where the
  author placed text well away from the dot. That's inherent at this zoom.

## Overlaps with other maps

- **Tikešrōmi** (Egypt): this map repeats Egyptian Coptic names (Ⲫⲓⲁⲣⲟ, Rakoti,
  Tikešrōmi…), but as separate Latin and Coptic layers, while Tikešrōmi uses one
  bilingual string. No exact names match, so both sets will show. Tikešrōmi is
  `region` there and `city` (on Cairo) here.
- **Constantinople Zoomed In**: this map has Κωνσταντινούπολη and
  `İstanbul / Цариград` (city) plus surrounding Thracian/Bithynian towns. No exact
  name matches at the time of checking.
- **Pölåbă … Slovenija**: the mosaic reaches about 45.5°N / 16°E, but its northern
  Balkan labels are in Kosovo/Sandžak/southern Serbia (plus București), so there's
  little or no overlap. No exact names match.

## Open questions

- Places labelled separately in two or three scripts (e.g. `Sãruna` / `Солун` /
  `Selânik`, `Kazan` / `Казан`, the Yiddish city names) are all kept as separate
  places (default). Should one be preferred?
- Bilingual labels in one layer (`Edirne / Одрин Αδριανούπολη`) are kept whole (default).
- Mountains are `park`, following the Wobanaki map. Mığon was moved to `region`.
- Island names in the town style (`Λέσβος`, `Χίος`, `Νάξος`, `Κρήτη`) stay `town`
  because the style can't be split. Reclassify them as `region` by hand if wanted.
- `Tikešrōmi` is `city` here but `region` in the Tikešrōmi map. Which is right?
- The named non-text layers (`kipros`, `PALESTINE`, `tolışistan`, `blank rojava`…)
  weren't imported. They look like fills, but haven't all been cropped.

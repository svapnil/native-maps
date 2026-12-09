# Tikešrōmi

`data/sources/tikesromi.json` · `sources/indigenous-place-names-2026-12-08/Tikešrōmi (3) (1) (1).psd`

- 2465×2850 px, a mosaic of 11 Google Maps screenshots. It covers the southern Nile
  Delta (Tala, Zifta and Horbeit on the top edge), Cairo, the Nile valley down to
  Ihnasya/Beni Suef, and the Faiyum. The Coptic names are for the cities, towns and the Nile.
- 81 text layers → 76 places. Skipped: 2 hidden and 3 empty (multi-run `?` layers).
  By kind: town 58, water 12, neighborhood 3, city 3.

## Style → kind

| Style | Count | Kind | Why |
|---|---|---|---|
| Roboto-Regular 12 px black, bilingual ("Halvan Ϩⲁⲗⲃⲁⲛ") | 57 | town | Every label sits beside a town or village in the crops. |
| NotoSansCoptic 11 px `[16,77,170]` (Ⲫⲓⲁⲣⲟ) | 12 | water | The Nile and its Rosetta/Damietta branches. |
| Roboto-Medium 10 px caps `[64,64,64]` (HALAMBREOUAT, PHILAKĒ, ŠATS) | 3 | neighborhood | Small caps inside central Cairo around the big label. They're districts, not regions. |
| Roboto-Medium 26 px black "Tikešrōmi" + NotoSansCoptic 26 px "Ϯⲕⲉϣⲣⲱⲙⲓ" | 1 + 1 | city | They aren't the map title. The crop shows them on central Cairo (Coptic Kešrōmi = al-Qāhira), so the place is Cairo. |
| Roboto-Medium 15 px black "Phiam Ⲫⲓⲁⲙ" | 1 | city | Medinet el-Faiyum, labelled on its urban area. |
| Roboto-Regular 12 px white "Lehōne Ⲗⲉϩⲱⲛⲉ" | 1 | town | El-Lahun. It renders dark in the composite (first-run colour is white), so it's an ordinary town label. |

Bilingual labels are kept whole ("Latin Coptic") as the unattended default.
"Ponmonros" and "Ⲡⲟⲛⲙⲟⲛⲣⲟⲥ" are separate layers, so they are two town labels at the
same spot. The two Cairo labels are kept the same way.

## Control points

10 anchors from the Delta to the southern edge: Horbeit, Tala, Menouf, Toukh,
Bilbeis, Helwan, Atfih, Sinnuris, Medinet el-Faiyum and Ihnasya. Residuals run
from 33 m to 1.17 km (median ≈ 0.3 km), and they show no north–south or east–west
drift. Atfih (1.17 km) uses Wikipedia's coarse coordinate.

Independent checks (not anchors; computed position vs the modern place):
Zeveve→Zefta 0.5 km, Voušēm→Ausim 0.6 km, Kahi→Qaha 0.9 km, Pousiri→Abusir 1.2 km,
Tikešrōmi→Cairo (downtown) 1.2 km, Kaliōpi→Qalyub 2.0 km, Howōr→Hawara (pyramid) 2.2 km,
Lehōne→El-Lahun (coarse coordinate) 2.6 km, Trōa→Tura 3.1 km.

## Open questions

- **Bilingual labels:** kept as one string ("Halvan Ϩⲁⲗⲃⲁⲛ"). There are two alternatives:
  (a) Latin only, with the Coptic in notes, or (b) Coptic only. Either needs a split
  rule in the extractor, which doesn't exist yet.
- **Double labels:** Cairo (Tikešrōmi / Ϯⲕⲉϣⲣⲱⲙⲓ) and Ponmonros / Ⲡⲟⲛⲙⲟⲛⲣⲟⲥ are
  each two separate layers, and both are kept. You may want to merge each pair into one bilingual label.
- **Cairo:** imported as `city`. The 26 px size could suggest a map title (`region`), but the
  crop places it on downtown Cairo.
- **Pišaei (Ibshaway):** it lands at 29.362, 30.677, which is 9.8 km from Wikipedia's
  coordinate for Ibsheway (29.445, 30.711). I suspect the Wikipedia coordinate,
  but I can't confirm that, so Pišaei isn't an anchor.
- The hidden layer "ⲠⲘⲀⲚϪⲒⲚⲐⲰⲞⲨϯ Ⲛ̀ⲚⲒⲬⲢⲒⲤⲦⲒⲀⲚⲞⲤ" and one hidden town label aren't imported.
- The 11 "Screenshot …" non-text layers are the basemap, not rasterized text.

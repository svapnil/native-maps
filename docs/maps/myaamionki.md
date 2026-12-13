# Myaamionki

`data/sources/myaamionki.json` · `sources/indigenous-place-names-2026-12-08/Myaamionki (47) (3) (1).psd`

- 26400×19000 px (444 MB). It covers the Miami homeland and its neighbours:
  Illinois from the Quad Cities and St. Louis east, all of Indiana, western and
  southern Ohio, southeastern Michigan (Flint, Detroit, Port Huron), the Windsor/
  Point Pelee shore of Ontario, and the Ohio River down to Point Pleasant, WV.
  Bounds after georeferencing: 38.49–43.10 °N, 90.93–81.89 °W.
- 917 places from the text layers. Skipped: 82 hidden, 33 empty, 6 stacked
  duplicates, 191 excluded (the generic words below).
  By kind: water 787, town 90, city 31, region 5, neighborhood 2, park 2.
- Languages: mostly Miami-Illinois (lower-case `…ionki`, `…siipiiwi`),
  Shawnee (`…thiipi`), Ojibwe/Potawatomi (`…-ziibi`, `…zaaga'igan`), plus Osage,
  Seneca, Wyandot and Lenape forms. Some names are in two languages
  ("Ininwewi-gichigami/ kihcikami", "Mihsi-siipiiwi/ Ñítaⁿ").

## Styles → kinds

| Style | Count | Kind | Why |
|---|---|---|---|
| Roboto-Regular 17 px blue `[77,129,198]` | 786 | water | Rivers and lakes; follows the watercourses in every crop. |
| NotoSansOsage 17 px blue | 1 | water | One Osage-script river label (𐓁𐓣𐓯𐓪𐓲𐓟) near the Missouri, same blue. |
| Roboto-Regular 25 px gray `[77,77,84]` | 85 | town | Villages and towns (Kickapoo Village, Waapo'kanite = Wapakoneta, Channahon). |
| Roboto-Regular 25 px dark gray `[47,47,51]` | 5 | town | Slightly darker but same size; crops show town labels (Teeyaahkiki = Kankakee, Moness = Momence). |
| Roboto-Regular/Medium 28–30 px black | 31 | city | Large settlements (Šikaakonki = Chicago, Waawiyaataanong = Detroit, Yataponʼhokwiki = Cincinnati). |
| Roboto-Regular 28 px gray `[77,77,84]` | 2 | region | Islands (Gichi-minishen = Grosse Ile, Zhedeg- minis). |
| Roboto-Regular 28 px green `[15,77,15]` | 3 | region | `pimiteewi` ×3, the Peoria Lake area (one copy over downtown Peoria, two along the lake). Not a park, not a single town. **Judgment call.** |
| Roboto-Regular 25 px green `[15,77,15]` | 2 | park | `mihsoolatenwi` has a park/landmark pin next to it. |
| Roboto-Bold 20 px gray `[121,121,132]` caps | 2 | neighborhood | MEETIHKOOŠIONKI (Fort Wayne), WAAWIAAHTANONKI (Terre Haute): district labels under a city. |

**Excluded** (`exclude`): the generic words `siipiiwi` (×147), `siipiwi`,
`ziibi`, `sí·pu`, `zibiwé` (all "river"), which are drawn as separate layers
next to a river name along its course, and one standalone `Village` on
Mississinewa Lake with no name nearby (385 px from the nearest town label, so it
wasn't joined). The river names themselves are all kept. I didn't join the
"river" words onto names with `joinToNearest`, because at confluences the nearest
name is often a different river.

**Flattened layers:** the 15 "label-like" non-text layers (working names) are opaque patches that hide
Google's own labels. Crops show no text in them, so they aren't imported.

## Georeferencing

The basemap is a mosaic of Google Maps screenshots with the Google labels
removed (only road shields remain), with visible gaps between tiles. A single
Web-Mercator fit still holds across the whole image: x and y scale agree
(28.83 vs 28.84 m/px), and no region shows drift.

14 control points, residuals 8–564 m (median ≈ 140 m):
Davenport (Oshkasha), Navy Pier tip (explicit px), Channahon, Flint (Tikibiing
Booskikamigaag), Detroit (Waawiyaataanong), Point Pelee tip (explicit px), Fort
Wayne (kiiihkayonki), Wapakoneta (Waapo'kanite), Kokomo (kokomo minooteeni),
Indianapolis (Ceenkwihtanonki, explicit px because a lower-case twin sits on
it), Terre Haute (kaawinšaahkionki), Cincinnati (Yataponʼhokwiki), Chillicothe
(the SE `Calaakaatha`, explicit px because there are two), St. Louis (šotó htą́wą).
Each identification was confirmed from the road shields and rivers in a crop.

Dropped as controls: the Blue Water Bridge (Port Huron) and the Kanawha–Ohio
confluence (Point Pleasant), both explicit pixel picks with ≈ 1 km residuals.
The error came from picking the pixel by eye, not from drift: the fit's x/y
scale stayed the same, and the St. Clair River labels land on the river.

Independent checks (not control points): Teeyaahkiki → Kankakee 0.15 km,
Moness → Momence 0.26 km, Kaagushkanik → Ann Arbor 0.40 km, Khioetoa → Windsor
0.15 km, Mąą Wiic → Rock Island 0.25 km, Girty's Town → St. Marys OH 0.23 km.
The lowest `pimiteewi` lands in downtown Peoria; the 7 `Gichigami-ziibi` labels
trace the Detroit and St. Clair Rivers up to Port Huron.

## Overlaps

- `TurtleIslandPhysical` (continent scale) covers this whole area. Expect
  shared names (rivers, Great Lakes, large cities) to be de-duplicated by
  `added` order.
- The east edge (Ohio River and WV) may touch the Tsenacommacah maps.

## Open questions

- **Case-variant twins:** four places have two visible layers at the same spot
  differing only in capitalisation (Ceenkwihtanonki/ceenkwihtanonki,
  Peeyankihšionki/…, Waayaahtanonki/…, Kiteepihkwana/…). Stacked-duplicate removal
  needs identical text, so both copies are kept. Should one be hidden in the PSD,
  or which casing is preferred?
- **Two names at one spot:** "Kickapoo Village" and "wiihkapaakani ašiihkiwi"
  are kept as two labels (default: keep both).
- **Line-break hyphens** are kept as written: "Naadowewi- gichigami",
  "Zhedeg- minis", "Mitigwaki- ziibiwishenying". There's no rename option, so
  these need fixing in the PSD or in the extractor.
- **Slash fragments of bilingual river names** are separate layers
  ("Kokothikithiipi/", "/ Ñítaⁿ", "/ kaanseenseepiiwi"). They're kept with
  their slashes (default: don't split or edit bilingual labels).
- `<sangamon> siipiiwi` keeps its angle brackets (a placeholder name?).
- `pimiteewi` as `region` (not park/water) is my call.
- The standalone `Village` on Mississinewa Lake is excluded. Does it belong to
  a name that isn't there?
- **Tooling:** this PSD's composite needs about 2.0 GB. With what ag-psd has already used, that goes over its
  default 2 GiB `totalMemoryLimit`, and `npm run psd:crop` on it fails (confirmed) with
  "Exceeded memory limit". I made my crops with a scratch script that passes
  `totalMemoryLimit: undefined` and respects the crop lock. No project script
  was changed.

## Additional hydronym and settlement corrections

- Restored 200 incomplete hydronym labels, including
  Deshkan-ziibi, using original PSD layer evidence
  and linguistic review.
- Standardized initial capitalization.
- Corrected Kiihkayonki and Wiihkapaakani-Ašiihkiwi.
- Preserved Kiteepihkwana as a settlement distinct
  from Kiteepihkwana siipiiwi.
- Removed the redundant Kickapoo Village descriptor.
- Retained 916 labels with unchanged control-point residuals.
- Three unmatched river descriptors remain unresolved.
- Original PSD remains unmodified.

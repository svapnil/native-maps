# sources/

Raw material for **generating** place data (`data/labels/*.json` → `data/places.sqlite`).
Nothing here is imported by the app or copied into `dist/`:

- Vite only bundles what `src/` imports plus `public/`.
- `vite.config.js` keeps `sources/` out of the dev-server file watcher.
- `.gitignore` keeps the large binaries here out of git (this README stays tracked).

Keep original filenames so it's always clear where a label came from. When a
labels JSON is transcribed from one of these images, set its `image.file` to the
path relative to `sources/`.

## indigenous-place-names-2026-12-08/

A snapshot of the "Indigenous Place Names folder (as of 8 Dec 2026)" — 42 files, ~1.8 GB.

### Map images (PNG, flattened) — the inputs for georeferencing

| Region | File | Size (px) |
|---|---|---|
| Turtle Island (N. America), overview | GreatTurtleIsland (62) (2) (2) (5).png | 21000×23500 |
| Turtle Island, physical | TurtleIslandPhysical (318) (1).png | 10000×6012 |
| Tsenacommacah–Wobanaki (US East Coast, incl. NYC) | Tsenacommacah-Wobanaki (13) (5) (4).png | 19900×16000 |
| Tsenacommacah–í·suwą huppeday | Tsenacommacah-í·suwą huppeday (16) (4) (4).png | 15800×12500 |
| Wallo Malakum area | WalloMalakumArea (2) (1).png | 8000×12000 |
| Karǫto | Karǫto (12) (1).png | 10500×7000 |
| teejóp | teejóp (1).png | 2065×1577 |
| Ski kigk | Ski kigk(1).png | 2000×795 |
| Hawaiian Islands | Hawaiianislands (6).png | 4300×2500 |
| Oʻahu | O_ahu (7) (6) (2) (3) (3) (copy).png | 5000×4000 |
| Maui–Molokaʻi–Lānaʻi–Kahoʻolawe | Maui-Moloka_i-Lāna_i-Kaho_olawe (4) (3).png | 8000×6000 |
| Tutuila | Tutuila.png | 2000×2000 |
| Upolu | Upolu.png | 5000×2200 |
| Aotearoa | Aotearoa (2) (2) (1).png | 2600×4000 |
| Kamcakka – Ainu Mosir | Kamcakka - Ainu Mosir (12).png | 7000×10000 |
| Sherqiy Türkistan – Kəšīr – Panjāb | Sherqiy Türkistan - Kəšīr - Panjāb (7) (4).png | 3000×2300 |
| Tikešrōmi | Tikešrōmi (3) (1) (1).png | 2465×2850 |
| Trapezounta–Paypert | Trapezounta-Paypert (4).png | 5750×5300 |
| Constantinople | Constantinople (3) (1).png | 3000×1765 |
| Pölåbă Łužica, Česko, Slovensko, Slovenija | Pölåbă Łužica Česko Slovensko (+Panónia) i Slovenija (10) (2) (1).png | 2700×2838 |

### Layered sources (PSD)

The Photoshop files behind most PNGs. Labels may be on their own text
layers, which could let us pull out names and positions directly instead of
transcribing them by hand. Some PSDs have no PNG yet: Myaamionki, Romi–Kurdistan–Caucasus–Ukraina–…,
CelticLand, Gōṇḍwāna, Pvkvn Huere, Kauaʻi–Niʻihau, Constantinople Zoomed In,
and a newer Sherqiy Türkistan – … – Bö revision.

### Reference documents

- `Indigenous place names part 1.odt`, `part 8.odt`, `part 11.odt`
- `Indigenous place names part 9 - Confederated Tribes of Colville.pdf`
- `Indigenous place names part 10B - Dän k_e.pdf`
- `Siraya_Dictionary_Version_2.pdf`, `Simpkins 1985.pdf`

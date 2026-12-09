# Native Maps

A minimal Google-Maps-style map. The basemap is OpenStreetMap vector tiles from OpenFreeMap (no API key), with every OSM place, POI and street-name label removed. The place names come from our own SQLite database.

```sh
npm install
npm run db:build    # PSDs -> data/labels/*.json -> data/places.sqlite (only re-reads changed PSDs)
npm run ingest -- status            # which PSDs are ingested / new / duplicates
npm run ingest -- add <file.psd>    # set up a new map (or ask Claude Code: the ingest-map skill)
npm run dev
```

### Working from a clone

The raw PSDs in `sources/` are not in the repository (they're large), so `db:build`
can't re-extract them. Everything generated from them is committed, though:
`data/labels/*.json` (labels in image pixels, plus control points) and
`data/places.sqlite`. `npm install && npm run dev` works straight away, and
`npm run db:import` rebuilds the database from the committed labels.

## Data flow

```
sources/…/*.psd + data/sources/<slug>.json ──(db:extract)──▶ data/labels/<slug>.json ──(db:import)──▶ data/places.sqlite ──(vite plugin)──▶ /api/places.geojson ──▶ MapLibre
 raw map  +  config: style→kind rules,                        generated labels in                     source of truth          dev: live from db
             control points                                    image pixels                                                     build: static file in dist/
```

- **The ingestion ledger** (`data/ingested.json`) records every ingested PSD by SHA-256, so duplicates are refused and builds only re-extract what changed.
- **PSD ingestion** reads every label's text, exact position, rotation and style from the PSD's text layers. No hand transcription. See **[docs/psd-ingestion.md](docs/psd-ingestion.md)**.
- **De-duplication:** importing the same PSD twice is an error, and when maps overlap the most recently added source wins (a whole-footprint replacement for revisions of the same map, same-place matching otherwise). See [docs/psd-ingestion.md](docs/psd-ingestion.md#de-duplication).
- **Georeferencing** converts pixel positions to lat/lon with a Web-Mercator fit from the control points, and prints each anchor's residual. See **[docs/georeferencing.md](docs/georeferencing.md)**.
- **`data/places.sqlite`** has the table `places(name, kind, lat, lon, angle, source, src_x, src_y, style, notes)`; see `data/schema.sql`.
- `kind` is one of `city | town | neighborhood | region | water | park`, and each kind has its own style and min zoom (`src/labels.js`). Water labels keep their rotation from the PSD.
- In dev, rebuilding the db reloads the page.

## Source material

`sources/` holds the raw maps, PSDs and reference docs. It is never bundled; see `sources/README.md`.
`data/archive/mockup.json` is the original hand-transcribed mockup, kept for reference but not imported.

## Later

- Bounding boxes / polygons per place

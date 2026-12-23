# Native Maps — Automatic River Label Generator

## Purpose
Generate repeated, rotated Indigenous hydronym labels from real river centerline geometry, without editing a PSD. This workflow extends the existing point-based water label architecture; it does not introduce a new renderer.

## Repository and workflow conventions
- Local repository: `~/Documents/native-maps`.
- Generator: `scripts/generate-river-labels.py` (initial Quinobequin prototype).
- Persistent generated geographical sources: `data/labels/<river-slug>-river.json`.
- Private downloaded geometry cache: `research/cache/` (do not commit raw caches).
- Use `npm run db:import` to transfer generated label sources into `data/places.sqlite`, then `npm run build`.
- Restart the existing Vite development server with Ctrl+C and `npm run dev`; refresh the browser.
- Supply complete copy-paste Terminal blocks beginning with `cd ~/Documents/native-maps`. Do not use pagers, force global PSD ingestion, or require Adobe software.

## Inputs and scholarly provenance
1. Obtain the exact Indigenous hydronym, spelling, referent and any linguistic notes from the user's research documents FIRST. Preserve diacritics, variant spellings, and uncertainty. Cite actual underlying publications where available; an ODT filename is internal provenance, not an independent scholarly citation.
2. Establish the modern geographic equivalent, river extent, and any historical limits on the name. Do not extend a name to tributaries or unrelated reaches without evidence.
3. Use OpenStreetMap or other suitable geographic sources for centerline geometry, not as authority for Indigenous linguistic claims. Preserve geometry attribution.

## Geometry retrieval
The initial generator uses an Overpass POST request to `https://overpass-api.de/api/interpreter` with an appropriate bounding box (south, west, north, east):

```overpass
[out:json][timeout:90];
way["waterway"="river"]["name"="Charles River"](41.95,-71.65,42.45,-70.95);
out geom;
```

Cache successful JSON responses under `research/cache/`. Check that the response contains usable line geometry and no server error/remark indicating incomplete results before caching. Prefer a cache key incorporating the exact query, or invalidate the cache if the query changes. For other rivers, change the name and bounds; never reuse Quinobequin's cache for a different query. Respect server rate limits. If retrieval times out or yields incomplete geometry, do not import partial results. Named ways can omit unnamed sections, contain branches, or duplicate reaches; inspect connected chains and compare retrieved length against a reliable expected river length. A plausible length alone is not proof of completeness.

## Placement and rotation algorithm
1. Read each way's ordered `(lon, lat)` vertices. Join compatible endpoints into connected chains; preserve gaps instead of bridging them with straight lines. Prefer shared OSM node IDs where available. Avoid duplicate ways and inappropriate branches.
2. Calculate cumulative great-circle distance along each chain (haversine). Interpolate a point at each desired along-river distance.
3. Initial spacing: approximately 6 km along the river. This is a tunable starting value, not a universal standard or an empirically verified match to existing labels. The prototype rejects labels within 2.5 km of another generated label in straight-line distance.
4. Estimate local direction from points 250 m upstream and downstream of each candidate. In north-up map coordinates:
   - `dx = (lon_b - lon_a) * cos(latitude_in_radians)`
   - `dy = -(lat_b - lat_a)`
   - `angle = degrees(atan2(dy, dx))`
   - Add/subtract 180 degrees as necessary to keep angle in [-90, 90].
5. Check that the text sits on the intended reach and follows its local tangent. Sharp meanders, broad reservoirs, islands and confluences may warrant manually adjusted placement or longer/shorter tangent windows. Do not claim that straight rotated text is curved text.

## Geographic source format
Use the existing geographic coordinate mode, with latitude and longitude in decimal degrees and angle in degrees:

```json
{
  "source": "example-river",
  "added": "YYYY-MM-DD",
  "coordinateMode": "geographic",
  "labels": [
    {
      "name": "Exact Indigenous hydronym",
      "kind": "water",
      "lat": 0,
      "lon": 0,
      "angle": -30,
      "notes": "Verified name provenance; geometry: OpenStreetMap contributors."
    }
  ]
}
```

The zero coordinates above are placeholders, not real placements. Use a unique river-specific source slug. Replace the generated source on reruns rather than appending duplicate records. Existing label rendering supplies water typography, rotation, collision handling and zoom-dependent sampling. Do not change global styling merely to make one river appear.

## Safe import and verification
- Before replacing an existing generated source, back it up; back up `data/places.sqlite` outside the repository.
- Prefer building a temporary database using `node scripts/import-labels.mjs --db "$TEST_DB"` and comparing old/new records. The importer may deduplicate nearby repeated water names (historically `SAME_PLACE_KM.water = 15`); inspect current importer logic rather than assuming all generated points survive. Stop if unrelated records disappear or change, or if rotations are lost. Do not globally reduce deduplication thresholds without reviewing consequences.
- After verification, install the temporary database or run `npm run db:import` and verify the live result. Example:

```bash
cd ~/Documents/native-maps
sqlite3 data/places.sqlite "SELECT name, kind, lat, lon, angle, source FROM places WHERE name='Quinobequin';"
npm run build
```

- Check generated count versus imported count, nonzero rotations, label spacing at multiple zooms, legibility, collision behavior, and clicky-poo. Existing repeated river labels may be sampled by zoom; absence at a distant zoom is not necessarily data loss.
- Stage only intentional generated sources, generator code, workflow documentation and verified database changes. Do not stage original ODTs, PSDs, raw caches or secrets.

## Initial case: Quinobequin
- Indigenous name: Quinobequin; user's notes gloss it as 'meandering' and identify it with the Charles River.
- Modern geometry query: Charles River, Massachusetts; bounds `41.95,-71.65,42.45,-70.95`.
- Prototype expected retrieved length: 100–160 km (roughly 129 km known river length); minimum 10 generated labels.
- Output: `data/labels/quinobequin-river.json`.
- Initial spacing 6 km, local tangent half-window 0.25 km, minimum straight-line separation 2.5 km.
- Status at documentation creation: generator launched by user; network retrieval, final imported count and visual alignment have NOT yet been confirmed. Update this section after verification. The initial script is hardcoded for Quinobequin; generalizing it into a command with river name, modern name, bounding box, expected length, spacing and output slug arguments is a future improvement.

## Lakes versus rivers
For lakes, use one `water` point near an appropriate interior position and choose rotation to follow the lake's long axis. Muhshapák (Mashapaug Pond, Union, CT) demonstrated that editing the JSON angle alone is insufficient: run the database import before rebuilding. River generation instead repeats labels along the centerline.

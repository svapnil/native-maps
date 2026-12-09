# PSD ingestion

The source maps are layered Photoshop files whose labels are **live text
layers**. Instead of copying names by hand from a flattened PNG, we read every
label's text, exact position, rotation and style straight from the PSD.

```
sources/…/<map>.psd ─┐
data/sources/<slug>.json ─┴─(extract)─▶ data/labels/<slug>.json ─(import)─▶ data/places.sqlite
  hand-written config         scripts/psd-extract.mjs   generated, committed   scripts/import-labels.mjs
                         └──────────── recorded in data/ingested.json (by sha256) ───────────┘
```

| Command | What it does |
|---|---|
| `npm run ingest -- status` | Lists every PSD under `sources/` and its state: ✓ ingested · • needs build · = duplicate · – removed/replaced · ○ new · ✗ missing. |
| `npm run ingest -- add <file.psd>` | Sets up a new PSD and refuses duplicates (see [Adding a new map](#adding-a-new-map)). |
| `npm run ingest -- check <slug>` | Extracts one map and georeferences it into a scratch db (`.cache/check/<slug>/`). Doesn't touch the ledger or `places.sqlite`, so it's safe to run in parallel. |
| `npm run db:build` (= `ingest -- build`) | Extracts only the PSDs that changed, records them in the ledger, then imports everything. Add `--force` to re-extract all. |
| `npm run psd:inspect -- <file.psd>` | Read-only survey of text styles and non-text layers. |
| `npm run psd:crop -- <file.psd> <x> <y> [w h]` | PNG crop of the PSD's composite around a pixel (output in `.cache/crops/`), for seeing a label style in context. |

## The ingestion ledger: `data/ingested.json`

This is the committed record of every PSD that has been ingested, **keyed by the
file's SHA-256**. A renamed, moved or copied file is still recognised as the
same file.

```jsonc
"0f6acb02de2b…": {
  "slug": "tsenacommacah-wobanaki",         // which data/sources config it belongs to
  "file": "sources/…/Tsenacommacah-Wobanaki (13) (5) (5).psd",
  "bytes": 251297846,
  "status": "active",                       // active | replaced | removed
  "firstIngestedAt": "…", "lastExtractedAt": "…",
  "extractor": 3,                           // EXTRACTOR_VERSION in scripts/psd-extract.mjs
  "configSha": "6511f90f…",                 // the config as it was at extraction
  "labels": 827
}
```

**Incremental builds:** a PSD is re-extracted only if it was never ingested,
its file changed, its config changed, its labels file is missing, or the
extractor version changed. Bump `EXTRACTOR_VERSION` whenever a change to the
extractor would produce different labels. An unchanged build doesn't parse any
PSD and takes about 0.5 s.

**Lifecycle:**
- A config whose PSD path now points to a different file is re-extracted, and
  the old file's entry becomes `replaced`.
- Deleting a config removes its generated labels on the next build, and the
  entry becomes `removed`. `ingest add` refuses such a file unless you pass `--readd`.

Hashes are cached in `.cache/sha256.json` (gitignored), keyed by path, size and
mtime. Without the cache, hashing the 1.5 GB of PSDs takes about 4 s.

## What we read from each text layer

| Field | From | Notes |
|---|---|---|
| `name` | layer text | Newlines collapsed. Letter-spaced text (`W Ə N I · K A M Ə K`) is joined back together, and a 2+ space gap counts as a word break. |
| `px`, `py` | centre of the layer's rendered bounds | In image pixels. This is what gets georeferenced. |
| `angle` | text transform `atan2(b, a)` | Clockwise degrees. Only stored when ≥ 1°. Used for `text-rotate` on river labels. |
| `style` | first style run | `font`, effective `size` (font size × transform scale, in image px), `color`. |
| `kind` | `style`, through the config's `kinds` rules | See below. |

Skipped: **hidden** layers (usually alternative copies, e.g. `Pawtuxunt copy 2`),
empty or punctuation-only text, and names in the config's `exclude` list.

**Stacked duplicates:** visible layers with the same text and kind within 40 px
of each other (`stackedDuplicatePx`) are accidental copies, and only one is kept.

**Descriptor joining** (`joinToNearest`): standalone words like `Village` are
joined onto the nearest name, giving `Tessamatuck Village`. Only names in the
*same font and colour* count as candidates, because the bold gray `VILLAGE`
sits nearer a blue river label than its real partner `ANAQUASHATANIK`. Pairs are
assigned across the whole map, closest first, so a name never takes two
descriptors (two `Village` labels were 116 px and 117 px from the same name). A
descriptor with no same-style name within `maxDistance` is reported and dropped.

The extractor also lists **non-text layers with label-like names**. These are
labels that were flattened into pixels and can't be read as text (e.g. `Lusum`).
Add real ones by hand under `extraLabels`.

Repeated labels are kept on purpose. Rivers carry their name many times along
their course (Patawomke × 13), and each copy becomes its own row with its own
angle. The app's search shows each name once.

## The source config: `data/sources/<slug>.json`

```jsonc
{
  "psd": "sources/indigenous-place-names-2026-12-08/<file>.psd",

  // first match wins; color within `tolerance` (default 16, RGB distance); sizes are effective px
  "kinds": [
    { "kind": "water",        "color": [77, 129, 198] },
    { "kind": "neighborhood", "font": "Roboto-Bold", "color": [121, 121, 132] },
    { "kind": "city",         "color": [77, 77, 84], "minSize": 27 },
    { "kind": "town",         "color": [77, 77, 84] }
  ],

  "added": "2026-12-08T23:30:00Z",              // required; later sources win when de-duplicating
  "exclude": ["…"],                             // text to drop
  "joinToNearest": [                            // descriptors joined onto the nearest same-style name
    { "text": "Village", "maxDistance": 200, "format": "{name} {text}" }
  ],
  "extraLabels": [                              // labels that only exist as pixels
    { "name": "Lusum", "kind": "town", "px": 13753, "py": 4721.5 }
  ],

  // georeferencing anchors, matched by label name (must match exactly one label)
  // or given as explicit { "px", "py" }
  "controlPoints": [
    { "name": "Pascoag", "note": "Pascoag, RI", "lat": 41.9554, "lon": -71.7020 }
  ]
}
```

Any text layer that matches no rule is reported as **unclassified** and left
out, so a new label style never slips through silently.

## Adding a new map

In Claude Code, the `ingest-map` skill (`.claude/skills/ingest-map/SKILL.md`)
walks through these steps, including how to classify a map's own label styles.


1. **Put the file under `sources/`.** `add` refuses files outside it, so every
   ingested PSD lives in the project but outside the app bundle.
2. **Run `npm run ingest -- add "sources/…/<map>.psd"`.** It refuses the file if:
   - it is byte-identical to a configured PSD, under any name or path;
   - the ledger already has it as active;
   - the ledger has it as removed or replaced (unless you pass `--readd`).

   If the file passes, `add`:
   - warns when the file name looks like another version of a configured map
     (same name apart from ` (n)` suffixes);
   - surveys the text styles and writes `data/sources/<slug>.json`, with
     `added` set to now and one `kinds` rule per style (font, colour, size ±0.5 px,
     plus a count and example names). Styles that exactly match a style in an
     already-ingested map get that kind, marked `suggestedFrom`. Everything else is `"TODO"`.
3. **Set every `TODO` kind** to `city|town|neighborhood|region|water|park|ignore`
   and review the suggested ones. The build refuses a config that still has a `TODO`.
   Styles vary between maps: CelticLand uses black 15/18/20 px text for
   settlements, where Wobanaki uses gray 25 px.
4. **Run `npm run db:build`.** Fix any unclassified styles, and decide about the
   flattened-text warnings (`extraLabels`). Until the map has at least 2 control
   points it is extracted but **not imported**, and `status` flags it.
5. **Add control points.** Pick 8 or more labels whose real location you know,
   spread over the whole image (see [georeferencing.md](georeferencing.md)).
   Then run `npm run db:build` again. Check the residuals, and check the map in `npm run dev`.
6. If the map can't be georeferenced reliably, set `"skipImport": "<reason>"` in
   its config. It is still extracted and tracked, but left out of `places.sqlite`.

## De-duplication

`scripts/import-labels.mjs` handles all sources together. They're processed
**oldest `added` first, and newer sources win.**

1. **The same file twice is an error, caught at three points.** `ingest add`
   refuses it, `ingest build` refuses two configs pointing at byte-identical
   files, and the import refuses two labels files with the same `image.sha256`.
   Nothing is written in any of these cases.
2. **A revision of the same map** (a newer save of a PSD already imported):
   if at least 50% (and at least 10) of an older source's labels inside the newer
   source's footprint re-appear in the newer one, by name and nearby, the newer
   source is treated as a revision. *All* older labels in that footprint are
   dropped, so labels that were renamed or deleted in the new version disappear too.
3. **A different map that overlaps:** only labels that clearly describe the same
   place are replaced. That means the same name and within a kind-specific distance
   (town 5 km, neighborhood 3 km, city/park 6 km, river 15 km, region 40 km).
   Everything else from both maps is kept.

"Same name" ignores case, Unicode form and separators (space, hyphen, `·`,
`:`, apostrophes), so `MANAHÁHTA·N` matches `Manaháhta·n` and `Punka-barre`
matches `Punka·barre`. The *footprint* is the image rectangle converted to
lat/lon, widened to cover any labels that hang over the canvas edge.

The import log reports every decision (`↻ revises …`, `⇄ supersedes …`) and the
number of labels kept and superseded per source.

These rules were tested on synthetic inputs, with no real overlapping PSD yet:
a duplicate file is rejected; a revision with 2 renamed, 2 deleted and 1 new
label gives exactly 826 = 827 − 4 + 3 places; an overlapping overview map
replaces `Manaháhta·n` and `Coaquannock` but keeps a same-name `Rippowam` 110 km away.

## Per-map notes

Each ingested map has a notes file in [`docs/maps/`](maps/), with coverage, counts, how each style was classified, control points and open questions.

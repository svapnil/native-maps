# Hybrid PSD and geographic ingestion

## New capabilities

- Hybrid extraction of editable text and embedded settlement markers.
- Multilingual grouping with explicit variant boundaries.
- Coordinate-specific orthographic corrections and suppressions.
- Manual recovery of rasterized placenames through source configuration.
- Direct geographic ingestion without PSD control points.
- Gazetteer-assisted coordinate reconciliation.
- Additional Unicode script support through supplemental Noto fonts.

## Geographic reconciliation

scripts/reconcile-geography.py audits existing settlement records
against locally downloaded GeoNames country datasets.

scripts/apply-geographic-corrections.py prepares coordinate overrides,
preserving original names and multilingual formatting. It defaults
to a dry run and requires --apply to modify source configuration.

Large displacements require explicit approval. Unique name matches
are candidates, not proof of settlement identity.

## Sources added

- afro-eurasia: 2939 extracted labels.
- constantinople-regional: 41 extracted labels.
- western-ukraine-gazetteer: 542 geographic records.

Afro-Eurasia supersedes romi-anadolu-balkanlar.
Regional Constantinople supplements the existing detailed map.

## Attribution

Contains data from GeoNames (https://www.geonames.org/),
licensed under Creative Commons Attribution 4.0 International
(https://creativecommons.org/licenses/by/4.0/).

GeoNames supplies settlement coordinates and selected linguistic
variants. Authored PSD names are retained during coordinate correction.

## Known limitations

Raster recovery remains partly manual. Some settlement positions,
multilingual groups, orthographic fragments and duplicate records
require further review.

Outstanding review areas include the Laz coast, West Bank,
Central Europe, Ireland and remaining Balkan ambiguities.

Raw PSDs and downloaded gazetteer caches are not committed.

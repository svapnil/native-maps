# PNG fallback ingestion

Prefer layered PSD sources whenever available.
Use PNG fallback when the original PSD is unavailable.

## Requirements

python3 -m venv .cache/png-tools
.cache/png-tools/bin/python -m pip install Pillow

## Workflow

1. Register the PNG with npm run ingest -- add.
2. Run scripts/png-fallback.py prepare SLUG IMAGE.
3. Inspect the overview and establish control points.
4. Review every overlapping tile using the contact sheets.
5. Record transcriptions and reviewed tiles in review.json.
6. Run png-fallback.py merge SLUG.
7. Run png-fallback.py audit SLUG.
8. Run npm run ingest -- check SLUG.
9. Verify geographic placement and orthography.
10. Run npm run db:import and visually inspect the atlas.
11. Commit generated labels, source configuration and database.

## Transcription requirements

- Review the entire image, not just major population centres.
- Preserve exact Indigenous orthography and diacritics.
- Preserve feature classifications and label rotation.
- Convert displayed coordinates to original tile coordinates.
- Deduplicate overlapping tile transcriptions.
- Retain legitimate repeated hydronyms.
- Flag uncertain readings rather than inventing names.
- Do not mark unreadable tiles as reviewed.
- Keep archaeological placeholders distinct from attested names.

## Limitations

PNG extraction requires assisted visual transcription.
The fallback script does not perform automatic OCR.
Control points must be established separately.
Completed tile review does not guarantee perfect transcription.
Large contact sheets may require smaller upload batches.

Avoid relying on Overpass or experimental calibration interfaces.

## Reference implementation

Karoto: 10500 x 7000 PNG, 117 label instances,
41 distinct names, five provisional control points.

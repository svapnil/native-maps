# Yaanga–Tisirr

`data/sources/yaanga-tisirr.json` · `sources/Yaanga-Tisirr (40) (1).psd`

- 14000×16179 px. Covers Southern California and northern Baja California.
- 546 extracted and imported labels. Skipped: 37 hidden, 58 empty,
  2 stacked duplicates.
- By kind: town 364, water 62, neighborhood 57, city 44,
  region 9, park 10.

## Label classification

| Font | RGB | Size (px) | Kind |
|---|---|---|---|
| Roboto-Regular | 77,77,84 | 24–26 | town |
| Roboto-Regular | 77,129,198 | 14–16 | water |
| Roboto-Bold | 121,121,132 | 19–21 | neighborhood |
| Roboto-Regular | 0,0,0 | 27–29 | city |
| Roboto-Regular | 0,0,0 | 29–31 | city |
| Roboto-Regular | 77,77,84 | 27–29 | region |
| Roboto-Regular | 24,128,59 | 24–26 | park |
| Roboto-Regular | 15,77,15 | 29–31 | park |
| Roboto-Medium | 0,0,0 | 29–31 | city |
| DejaVuSans | 77,77,84 | 24–26 | town |
| Roboto-Regular | 77,129,198 | 17–19 | water |
| Roboto-Regular | 77,77,84 | 25–27 | town |
| Roboto-Bold | 121,121,132 | 29–31 | region |

JHLUMÚK is a geographic region rather than a neighborhood.
Both Šimiyi labels intentionally represent distinct locations
and are retained.

## Georeferencing

Ten control points, using a single north-up Web Mercator fit.

| Control point | Residual (m) |
|---|---:|
| Woilu | 196 |
| Syuxtun | 215 |
| Sišolop | 41 |
| Yaanga | 299 |
| Kuukaamonga | 194 |
| Séx’i | 205 |
| Teméekunga | 338 |
| Tisirr | 355 |
| Waakwa'tay | 650 |
| Uwa’ ’Maay | 191 |

Mean residual: 268.4 m. Range: 41–650 m.

Initially, modern city-center coordinates gave substantially higher
residuals. More precise coordinates supplied by the map author for
Syuxtun, Tisirr and Uwa’ ’Maay improved the fit.

Independent checks by the map author confirmed Juyuanga,
Pasbenga, Lukupangna and both Šimiyi locations.

## Flattened layers

Three non-text layers were flagged: `tehan --`, `ha'karui`
and `uwa' 'maay`. Corresponding live-text labels already exist
in the extracted data, so no extra labels were added.

## Integration

All 546 labels retained; none superseded.
Existing source counts remained unchanged.
Visually verified in the local development website.

The database was rebuilt using `db:import` because the other
source PSDs were not available in the local checkout.

## Open questions

- Yaw Tekwan appears slightly south of its intended position.

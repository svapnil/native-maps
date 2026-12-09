// OpenStreetMap vector tiles (OpenFreeMap, no API key) with every place / POI /
// street-name label stripped. Route shields stay, like the mockup.
const STYLE_URL = 'https://tiles.openfreemap.org/styles/liberty';

const DROP_SOURCE_LAYERS = new Set(['place', 'poi', 'water_name', 'aerodrome_label', 'mountain_peak', 'housenumber']);
const DROP_IDS = [/^highway-name-/, /^waterway_line_label$/, /^building-3d$/];

// light Google-ish palette tweaks
const PAINT = {
  background: { 'background-color': '#f5f3f0' },
  water: { 'fill-color': '#aadaff' },
  waterway_river: { 'line-color': '#aadaff' },
  waterway_other: { 'line-color': '#aadaff' },
  park: { 'fill-color': '#d4ecd0', 'fill-opacity': 1 },
};

const REF = ['to-string', ['get', 'ref']];
const HAS_DIGIT = ['any', ...'0123456789'.split('').map((d) => ['in', d, REF])];

export async function loadBasemapStyle() {
  const style = await (await fetch(STYLE_URL)).json();
  style.layers = style.layers.filter(
    (l) => !DROP_SOURCE_LAYERS.has(l['source-layer']) && !DROP_IDS.some((re) => re.test(l.id))
  );
  for (const l of style.layers) {
    Object.assign((l.paint ??= {}), PAINT[l.id]);
    // Keep numbered route shields (495, 25A) but drop lettered ones, which
    // abbreviate road names (GCP = Grand Central Pkwy, JR, CI, …).
    if (/shield/.test(l.id)) l.filter = ['all', l.filter ?? true, HAS_DIGIT];
  }
  return style;
}

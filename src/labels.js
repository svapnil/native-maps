// Symbol layers for our own place names, styled per `kind`.
// Later layers win label collisions, so the most important kinds go last.
const FONT = ['Noto Sans Regular'];
const HALO = { 'text-halo-color': 'rgba(255,255,255,0.9)', 'text-halo-width': 1.5 };

const KINDS = [
  {
    kind: 'neighborhood', minzoom: 9.5,
    layout: { 'text-size': ['interpolate', ['linear'], ['zoom'], 10, 9.5, 14, 13], 'text-transform': 'uppercase', 'text-letter-spacing': 0.08 },
    paint: { 'text-color': '#6f7378' },
  },
  {
    kind: 'water', minzoom: 7,
    layout: {
      'text-font': ['Noto Sans Italic'], 'text-size': 11.5, 'text-letter-spacing': 0.05,
      // keep the river-following angle from the source map
      'text-rotate': ['coalesce', ['get', 'angle'], 0], 'text-rotation-alignment': 'map',
    },
    paint: { 'text-color': '#3f7dc4', 'text-halo-color': 'rgba(170,218,255,0.6)' },
  },
  {
    kind: 'park', minzoom: 8,
    layout: { 'text-size': 12 },
    paint: { 'text-color': '#3c8a3f' },
  },
  {
    kind: 'town', minzoom: 6,
    layout: { 'text-size': ['interpolate', ['linear'], ['zoom'], 6, 9.5, 8, 11, 12, 14] },
    paint: { 'text-color': '#3c4043' },
  },
  {
    kind: 'region', minzoom: 5,
    // keep source casing: "MERIOKE" is letter-spaced caps, "Metouac" a large plain label
    layout: {
      'text-size': ['interpolate', ['linear'], ['zoom'], 5, 10, 7, 12, 12, 17],
      'text-letter-spacing': [
        'case',
        ['!=', ['coalesce', ['get', 'angle'], 0], 0], 0.22,
        ['==', ['get', 'name'], ['upcase', ['get', 'name']]], 0.35,
        0.02
      ],
      'text-rotate': ['coalesce', ['get', 'angle'], 0],
      'text-rotation-alignment': 'map',
      'text-field': [
        'case',
        ['>=', ['index-of', '\n', ['get', 'name']], 0],
        ['format',
          ['slice', ['get', 'name'], 0, ['index-of', '\n', ['get', 'name']]],
          { 'font-scale': 1.0 },
          '\n', {},
          ['slice', ['get', 'name'], ['+', ['index-of', '\n', ['get', 'name']], 1]],
          { 'font-scale': 0.65 }
        ],
        ['get', 'name']
      ],
    },
    paint: { 'text-color': ['case', ['==', ['get', 'name'], ['upcase', ['get', 'name']]], '#7f8489', '#45484d'] },
  },
  {
    kind: 'city', minzoom: 4,
    layout: { 'text-size': ['interpolate', ['linear'], ['zoom'], 4, 11, 6, 13, 12, 19] },
    paint: { 'text-color': '#202124' },
  },
];

export const LABEL_LAYER_IDS = KINDS.map((k) => `places-${k.kind}`);

export function addPlaceLabels(map, data) {
  map.addSource('places', { type: 'geojson', data });
  for (const { kind, minzoom, layout, paint } of KINDS) {
    map.addLayer({
      id: `places-${kind}`,
      type: 'symbol',
      source: 'places',
      minzoom,
      filter: ['==', ['get', 'kind'], kind],
      layout: { 'text-field': ['get', 'name'], 'text-font': FONT, 'text-max-width': 8, 'text-padding': 2, ...layout },
      paint: { ...HALO, ...paint },
    });
  }
}

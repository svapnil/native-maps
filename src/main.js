import * as maplibregl from 'maplibre-gl';
// MapLibre finds its worker relative to its own module URL at runtime, which the
// bundler can't see, so production builds shipped without it. Import it as an
// asset so Vite emits it, and point MapLibre at that URL explicitly.
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url';
maplibregl.setWorkerUrl(workerUrl);
import 'maplibre-gl/dist/maplibre-gl.css';
import './style.css';
import { loadBasemapStyle } from './basemap.js';
import { addPlaceLabels, LABEL_LAYER_IDS } from './labels.js';

const [style, places] = await Promise.all([
  loadBasemapStyle(),
  fetch(`${import.meta.env.BASE_URL}api/places.geojson`).then((r) => r.json()),
]);

const map = new maplibregl.Map({
  container: 'map',
  style,
  // start on Manahahta·n (Manhattan), with the whole island in view
  center: [-73.968, 40.778],
  zoom: 11.6,
  attributionControl: { compact: true },
});
map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'bottom-right');
map.addControl(new maplibregl.ScaleControl(), 'bottom-left');

map.on('load', () => {
  addPlaceLabels(map, places);
  map.addSource('selected', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
  map.addLayer({
    id: 'selected', type: 'circle', source: 'selected',
    paint: { 'circle-radius': 7, 'circle-color': '#ea4335', 'circle-stroke-color': '#fff', 'circle-stroke-width': 2 },
  }, LABEL_LAYER_IDS[0]);
});

// ---- search -------------------------------------------------------------
const ZOOM_FOR = { city: 11, region: 10, town: 12.5, park: 13, water: 12, neighborhood: 14 };
const fold = (s) => s.normalize('NFD').replace(/[̀-ͯ·\-\s]/g, '').replace(/ə/gi, 'e').toLowerCase();
// rivers repeat their name along the line; list each name+kind once
const seen = new Set();
const index = places.features
  .filter((f) => { const k = f.properties.kind + '|' + f.properties.name; return !seen.has(k) && seen.add(k); })
  .map((f) => ({ f, key: fold(f.properties.name) }));

const q = document.getElementById('q');
const results = document.getElementById('results');
let matches = [];
let active = 0;

function render() {
  results.hidden = matches.length === 0;
  results.innerHTML = '';
  matches.forEach(({ f }, i) => {
    const li = document.createElement('li');
    li.className = i === active ? 'active' : '';
    li.innerHTML = `<span class="name"></span><span class="kind">${f.properties.kind}</span>`;
    li.querySelector('.name').textContent = f.properties.name;
    li.onmousedown = (e) => { e.preventDefault(); select(f); };
    results.append(li);
  });
}

function select(f) {
  q.value = f.properties.name;
  matches = [];
  render();
  q.blur();
  map.getSource('selected').setData(f);
  map.flyTo({ center: f.geometry.coordinates, zoom: ZOOM_FOR[f.properties.kind] ?? 12 });
}

q.addEventListener('input', () => {
  const k = fold(q.value);
  matches = k ? index.filter((e) => e.key.includes(k)).sort((a, b) => a.key.indexOf(k) - b.key.indexOf(k)).slice(0, 8) : [];
  active = 0;
  render();
});
q.addEventListener('keydown', (e) => {
  if (!matches.length) return;
  if (e.key === 'ArrowDown') active = (active + 1) % matches.length;
  else if (e.key === 'ArrowUp') active = (active - 1 + matches.length) % matches.length;
  else if (e.key === 'Enter') return select(matches[active].f);
  else if (e.key === 'Escape') { matches = []; return render(); }
  else return;
  e.preventDefault();
  render();
});
q.addEventListener('blur', () => { matches = []; render(); });

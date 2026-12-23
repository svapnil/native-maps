import { shoshoniPlacePronunciation } from "./pronunciation/shoshoni.js";
import placeEnhancements from "../data/enhancements/pilot.json";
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
  showPlaceDetails(f);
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


// ---- clickable place details -----------------------

const placeSidebar = document.getElementById('place-sidebar');

let selectedPlace = null;


function findPlaceEnhancement(feature) {
  const props = feature.properties || {};
  const [lon, lat] = feature.geometry.coordinates;

  return placeEnhancements.find(record =>
    record.name === props.name &&
    record.kind === props.kind &&
    Math.abs(record.lat - lat) < 0.001 &&
    Math.abs(record.lon - lon) < 0.001
  ) || {};
}


// ---- on-demand enhanced research -------------------

let enhancementIndexPromise = null;

async function loadEnhancedPlace(feature) {
  const name = feature.properties.name;
  const kind = feature.properties.kind;
  const [lon, lat] = feature.geometry.coordinates;

  const base = `${import.meta.env.BASE_URL}enhancements/`;

  try {
    if (!enhancementIndexPromise) {
      enhancementIndexPromise = fetch(base + 'index.json')
        .then(response => {
          if (!response.ok) return {};
          return response.json();
        })
        .catch(() => ({}));
    }

    const index = await enhancementIndexPromise;

    const match = Object.entries(index).find(([key, value]) =>
      value[0] === name &&
      value[1] === kind &&
      Math.abs(value[2] - lat) < 0.001 &&
      Math.abs(value[3] - lon) < 0.001
    );

    if (!match) return;

    const response = await fetch(base + match[0] + '.json');

    if (!response.ok) return;

    const record = await response.json();

    // Never overwrite another place's open sidebar.
    if (selectedPlace !== feature || placeSidebar.hidden) return;

    const fields = {
      pronunciation: 'place-pronunciation',
      etymology: 'place-etymology',
      notes: 'place-notes',
      sources: 'place-sources'
    };

    for (const [key, id] of Object.entries(fields)) {
      if (typeof record[key] === 'string' && record[key].trim()) {
        
        if (key === 'sources') {
          renderPlaceSources(record[key]);
        } else {
          document.getElementById(id).textContent = record[key];
        }

      }
    }

    if (record.needs_review) {
      const sources = document.getElementById('place-sources');

      sources.append(
        '\n\nAI-assisted research draft — awaiting review.');
    }

  } catch (error) {
    console.warn('Enhancement unavailable:', error);
  }
}


function renderPlaceSources(value) {
  const el = document.getElementById('place-sources');
  el.replaceChildren();
  el.style.whiteSpace = 'pre-wrap';
  el.style.overflowWrap = 'anywhere';

  const text = typeof value === 'string' && value.trim()
    ? value
    : 'Not yet available';

  for (const part of text.split(/(https?:\/\/[^\s<>]+)/g)) {
    if (/^https?:\/\//.test(part)) {
      const link = document.createElement('a');
      link.href = part;
      link.textContent = part;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.style.color = '#337ab7';
      link.style.textDecoration = 'underline';
      el.append(link);
    } else {
      el.append(document.createTextNode(part));
    }
  }
}

function showPlaceDetails(feature) {
  const props = feature.properties || {};
  const coordinates = feature.geometry?.coordinates;

  if (!Array.isArray(coordinates) ||
      feature.geometry.type !== 'Point') return;

  selectedPlace = feature;

  document.getElementById('place-name').textContent =
    props.name || 'Unnamed place';

  document.getElementById('place-kind').textContent =
    props.kind || 'Place';

  const [rawLon, lat] = coordinates;
  const lon = ((rawLon + 180) % 360 + 360) % 360 - 180;

  const latitude =
    `${Math.abs(lat).toFixed(5)}° ${lat >= 0 ? 'N' : 'S'}`;

  const longitude =
    `${Math.abs(lon).toFixed(5)}° ${lon >= 0 ? 'E' : 'W'}`;

  document.getElementById('place-coordinates').textContent =
    `${latitude}, ${longitude}`;

  // Future metadata fields. No invented research.
  const fields = {
    pronunciation: 'place-pronunciation',
    etymology: 'place-etymology',
    notes: 'place-notes',
    sources: 'place-sources'
  };

  for (const [key, id] of Object.entries(fields)) {
    const enhanced = findPlaceEnhancement(feature);
    const value = enhanced[key] ?? props[key] ?? shoshoniPlacePronunciation(props.name || "")?.[key];

    if (key === 'sources') {
      renderPlaceSources(value);
      continue;
    }


    document.getElementById(id).textContent =
      typeof value === 'string' && value.trim()
        ? value
        : 'Not yet available';
  }

  // Reuse existing search selection highlighting.
  map.getSource('selected')?.setData({
    type: 'FeatureCollection',
    features: [{
      type: 'Feature',
      geometry: feature.geometry,
      properties: {}
    }]
  });

  placeSidebar.hidden = false;
  void loadEnhancedPlace(feature).then(() => loadLocalResearchPreview(feature));
  document.body.classList.add('place-sidebar-open');
}

function closePlaceDetails() {
  selectedPlace = null;
  placeSidebar.hidden = true;
  document.body.classList.remove('place-sidebar-open');

  map.getSource('selected')?.setData({
    type: 'FeatureCollection',
    features: []
  });
}

document.getElementById('place-close')
  .addEventListener('click', closePlaceDetails);

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !placeSidebar.hidden) {
    closePlaceDetails();
  }
});

map.on('load', () => {
  // Includes ordinary places AND major hydronyms.
  const clickableLayers = map.getStyle().layers
    .filter(layer =>
      layer.type === 'symbol' &&
      layer.source === 'places'
    )
    .map(layer => layer.id);

  function placeAt(point) {
    if (!clickableLayers.length) return null;

    const hits = map.queryRenderedFeatures(point, {
      layers: clickableLayers
    });

    return hits.find(feature =>
      feature.geometry?.type === 'Point' &&
      feature.properties?.name
    ) || null;
  }

  map.on('click', event => {
    const feature = placeAt(event.point);

    if (feature) {
      showPlaceDetails(feature);
    }
  });

  map.on('mousemove', event => {
    map.getCanvas().style.cursor =
      placeAt(event.point) ? 'pointer' : '';
  });

  // Handle selection made before the map finished loading.
  if (selectedPlace) showPlaceDetails(selectedPlace);
});


// ---- local research preview ----

let localResearchPromise = null;

async function loadLocalResearchPreview(feature) {
  if (!import.meta.env.DEV) return;

  try {
    if (!localResearchPromise) {
      localResearchPromise = fetch(
        '/@fs/' + "/Users/abhishekkodumagulla/Documents/native-maps/research/sidebar-preview/index.json"
      ).then(r => r.ok ? r.json() : [])
       .catch(() => []);
    }

    // ---- semantic research preview ----
    const rawRecords = await localResearchPromise;

    const semanticRecords = await fetch(
      '/@fs/' + "/Users/abhishekkodumagulla/Documents/native-maps/research/sidebar-preview/semantic.json",
      { cache: 'no-store' }
    ).then(r => r.ok ? r.json() : [])
     .catch(() => []);

    const recordsByKey = new Map();

    const keyFor = r =>
      JSON.stringify([r.name, r.kind, r.lat, r.lon]);

    for (const r of rawRecords) {
      recordsByKey.set(keyFor(r), r);
    }

    for (const r of semanticRecords) {
      const key = keyFor(r);
      recordsByKey.set(key, {
        ...recordsByKey.get(key),
        ...r
      });
    }

    const records = [...recordsByKey.values()];

    if (selectedPlace !== feature || placeSidebar.hidden) {
      return;
    }

    const props = feature.properties || {};
    const [lon, lat] = feature.geometry.coordinates;

    const candidates = records
      .filter(r =>
        r.name === props.name &&
        r.kind === props.kind
      )
      .map(r => ({
        record: r,
        distance: Math.hypot(
          (r.lat - lat) * 111.195,
          (r.lon - lon) * 111.195 *
            Math.cos(lat * Math.PI / 180)
        )
      }))
      .filter(r => r.distance <= 1)
      .sort((a, b) => a.distance - b.distance);

    const record = candidates.length &&
      (candidates.length === 1 ||
       candidates[1].distance - candidates[0].distance > 0.05)
      ? candidates[0].record
      : null;

    if (!record) return;

    const fields = {
      pronunciation: 'place-pronunciation',
      etymology: 'place-etymology',
      notes: 'place-notes',
      sources: 'place-sources'
    };

    for (const [key, id] of Object.entries(fields)) {

      const value = record[key];
      const el = document.getElementById(id);

      if (!value || !el) continue;

      const existing = el.textContent.trim();

      // Never replace information already displayed.
      if (
        existing &&
        !/^not yet available\.?$/i.test(existing)
      ) continue;

      el.textContent = value;
    }

  } catch (error) {
    console.warn('Local research preview:', error);
  }
}


/* TARIHIKA_ETYMOLOGY */
const tarihikaSidebarObserver = new MutationObserver(() => {
    const headings = document.querySelectorAll(
        'h1, h2, h3, h4, strong, b, div, span'
    );

    const items = Array.from(headings).filter(
        el => el.children.length === 0
    );

    if (!items.some(el => el.textContent.trim() === 'Tarihika')) {
        return;
    }

    const heading = items.find(
        el => el.textContent.trim() === 'Language & etymology'
    );

    if (!heading) return;

    const field = heading.nextElementSibling ||
                  heading.parentElement.nextElementSibling;

    if (field && field.textContent.trim() === 'Not yet available') {
        field.style.whiteSpace = 'pre-line';
        field.textContent =
            "Timukua (Timucua language)\n\n" +
            "Strong town. tari ‘strong, firm’ + hika ‘town’.";
    }
});

tarihikaSidebarObserver.observe(document.body, {
    childList: true,
    subtree: true
});

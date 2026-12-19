// Serves data/places.sqlite as GeoJSON at /api/places.geojson in dev
// (re-read on every request, page reloads when the db changes) and emits
// the same file into dist/ on build so the built site stays fully static.
import { DatabaseSync } from 'node:sqlite';
import { resolve } from 'node:path';

const ROUTE = 'api/places.geojson';

function readPlaces(dbPath) {
  const db = new DatabaseSync(dbPath, { readOnly: true });
  const rows = db.prepare('SELECT id, name, kind, lat, lon, angle, notes FROM places').all();
  db.close();
  return {
    type: 'FeatureCollection',
    features: rows.map(({ id, name, kind, lat, lon, angle, notes }) => ({
      type: 'Feature',
      id,
      properties: {
        name,
        kind,
        ...(angle == null ? {} : { angle }),
        ...placeResearchProperties(notes)
      },
      geometry: { type: 'Point', coordinates: [lon, lat] },
    })),
  };
}

export default function places({ db = 'data/places.sqlite' } = {}) {
  const dbPath = resolve(db);
  return {
    name: 'places-sqlite',
    configureServer(server) {
      server.watcher.add(dbPath);
      server.watcher.on('change', (f) => {
        if (resolve(f) === dbPath) server.ws.send({ type: 'full-reload' });
      });
      server.middlewares.use('/' + ROUTE, (_req, res) => {
        res.setHeader('Content-Type', 'application/geo+json');
        res.end(JSON.stringify(readPlaces(dbPath)));
      });
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: ROUTE, source: JSON.stringify(readPlaces(dbPath)) });
    },
  };
}


function placeResearchProperties(rawNotes) {
  if (typeof rawNotes !== 'string' || !rawNotes.trim()) {
    return {};
  }

  const sources = [];

  const notes = rawNotes.replace(
    /(?:Name attestation|Sources?|River geometry):\s*([^\n]+)/gi,
    (_, citation) => {
      sources.push(citation.trim());
      return '';
    }
  ).replace(/\n{3,}/g, '\n\n').trim();

  return {
    ...(notes ? { notes } : {}),
    ...(sources.length
      ? { sources: [...new Set(sources)].join('\n\n') }
      : {})
  };
}

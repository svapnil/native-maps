// Serves data/places.sqlite as GeoJSON at /api/places.geojson in dev
// (re-read on every request, page reloads when the db changes) and emits
// the same file into dist/ on build so the built site stays fully static.
import { DatabaseSync } from 'node:sqlite';
import { resolve } from 'node:path';

const ROUTE = 'api/places.geojson';

function readPlaces(dbPath) {
  const db = new DatabaseSync(dbPath, { readOnly: true });
  const rows = db.prepare('SELECT id, name, kind, lat, lon, angle FROM places').all();
  db.close();
  return {
    type: 'FeatureCollection',
    features: rows.map(({ id, name, kind, lat, lon, angle }) => ({
      type: 'Feature',
      id,
      properties: angle == null ? { name, kind } : { name, kind, angle },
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

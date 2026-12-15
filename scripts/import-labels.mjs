// Rebuilds data/places.sqlite from every data/labels/*.json file.
//
//   node scripts/import-labels.mjs [--labels-dir DIR] [--db FILE]
//
// 1. Georeference: each labels file holds positions in *pixel* coordinates of
//    its source image plus control points (pixel -> lat/lon). We fit a
//    Web-Mercator transform (see docs/georeferencing.md) and convert every label.
// 2. Guard: two labels files made from the same image (same sha256) is an error.
// 3. De-dup across sources: the newest source (by "added") wins. See
//    docs/psd-ingestion.md#de-duplication.
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, readdirSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, resolve } from 'node:path';
import { parseArgs } from 'node:util';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const { values: args } = parseArgs({ options: { 'labels-dir': { type: 'string' }, db: { type: 'string' } } });
const labelsDir = resolve(args['labels-dir'] ?? join(root, 'data/labels'));
const dbPath = resolve(args.db ?? join(root, 'data/places.sqlite'));

// Same name within this distance of a newer label = the same place (km).
// Generous compared with georeferencing error (~0.5–3 km), small compared with
// the spacing of distinct places that share a name.
const SAME_PLACE_KM = { city: 6, town: 5, neighborhood: 3, park: 6, region: 40, water: 15 };
// A newer source that re-labels at least this share of an older source's
// labels inside its footprint is treated as a *revision* of that map: the older
// source's labels in that footprint are all dropped (so removed / renamed
// labels go away too).
const REVISION_SHARE = 0.5;
const REVISION_MIN_LABELS = 10;

// ---- georeferencing -----------------------------------------------------------
const mercY = (lat) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
const invMercY = (y) => (360 / Math.PI) * Math.atan(Math.exp(y)) - 90;

// least squares fit of v = a*u + b
function fit(us, vs) {
  const n = us.length;
  const mu = us.reduce((s, x) => s + x, 0) / n;
  const mv = vs.reduce((s, x) => s + x, 0) / n;
  let num = 0, den = 0;
  for (let i = 0; i < n; i++) { num += (us[i] - mu) * (vs[i] - mv); den += (us[i] - mu) ** 2; }
  const a = num / den;
  return { a, b: mv - a * mu };
}

const kmBetween = (lon1, lat1, lon2, lat2) =>
  Math.hypot((lon2 - lon1) * 111.32 * Math.cos(((lat1 + lat2) / 2) * Math.PI / 180), (lat2 - lat1) * 110.54);

function georeferencer(controlPoints) {
  if (controlPoints.length < 2) throw new Error('need at least 2 control points');
  const fx = fit(controlPoints.map((c) => c.px), controlPoints.map((c) => c.lon));
  const fy = fit(controlPoints.map((c) => c.py), controlPoints.map((c) => mercY(c.lat)));
  const toLngLat = (px, py) => [fx.a * px + fx.b, invMercY(fy.a * py + fy.b)];
  // report residuals so bad control points are easy to spot
  for (const c of controlPoints) {
    const [lon, lat] = toLngLat(c.px, c.py);
    console.log(`  ${c.label.padEnd(32)} residual ${(kmBetween(lon, lat, c.lon, c.lat) * 1000).toFixed(0).padStart(5)} m`);
  }
  return toLngLat;
}

// Loose name comparison for "same place": case, Unicode form and separators
// (space, hyphen, interpunct, colon, apostrophes) don't count.
const fold = (s) => s.normalize('NFC').toLowerCase().replace(/[\s\-‐–·.:'’ʼ]/g, '');

// ---- load + georeference every source ----------------------------------------
const priorities = JSON.parse(
  readFileSync(join(root, 'data/source-priorities.json'), 'utf8')
);

const sources = readdirSync(labelsDir).filter((f) => f.endsWith('.json')).map((file) => {
  const doc = JSON.parse(readFileSync(join(labelsDir, file), 'utf8'));
  return { file, doc, name: doc.source ?? file, added: doc.added ?? '', priority: priorities[doc.source ?? file] ?? 0 };
});
// not georeferenced yet (freshly added PSD): leave it out rather than fail
for (let i = sources.length - 1; i >= 0; i--) {
  if (sources[i].doc.skipImport) {
    console.log(`⚠ ${sources[i].file}: skipImport — ${sources[i].doc.skipImport}`);
    sources.splice(i, 1);
  } else if (sources[i].doc.coordinateMode !== 'geographic' && (sources[i].doc.controlPoints?.length ?? 0) < 2) {
    console.log(`⚠ ${sources[i].file}: fewer than 2 control points — not imported yet`);
    sources.splice(i, 1);
  }
}
// oldest first; later sources override earlier ones
sources.sort((a, b) => a.priority - b.priority || a.added.localeCompare(b.added) || a.file.localeCompare(b.file));

const byHash = new Map();
for (const s of sources) {
  const h = s.doc.image?.sha256;
  if (!h) continue;
  if (byHash.has(h)) {
    console.error(`✗ ${s.file} and ${byHash.get(h).file} were extracted from the same image (sha256 ${h.slice(0, 12)}…):`);
    console.error(`    ${s.doc.image.file}\n    ${byHash.get(h).doc.image.file}\n  Remove one of their data/sources configs.`);
    process.exit(1);
  }
  byHash.set(h, s);
}

for (const s of sources) {
  console.log(`${s.file}  (added ${s.added || '?'}):`);
  const geographic = s.doc.coordinateMode === 'geographic';

  if (geographic) {
    for (const l of s.doc.labels) {
      if (!Number.isFinite(l.lat) || !Number.isFinite(l.lon) ||
          Math.abs(l.lat) > 90 || Math.abs(l.lon) > 180) {
        throw new Error(`Invalid geographic coordinates: ${s.name}: ${l.name}`);
      }
    }
  }

  const toLngLat = geographic
    ? null
    : georeferencer(s.doc.controlPoints);
  s.labels = s.doc.labels.map((l) => {
    const [lon, lat] = l.lat != null ? [l.lon, l.lat] : toLngLat(l.px, l.py);
    return { ...l, lon, lat, key: fold(l.name), source: s.name };
  });
  // footprint: the image rectangle in lat/lon (exact for unrotated Mercator),
  // grown to cover the source's own labels (text can overhang the canvas edge)
  const { width, height } = s.doc.image ?? {};
  const pts = s.labels.map((l) => [l.lon, l.lat]);
  if (!geographic && width && height && s.doc.controlPoints.length >= 2) pts.push(toLngLat(0, 0), toLngLat(width, height));
  if (pts.length) s.footprint = {
    w: Math.min(...pts.map((p) => p[0])), e: Math.max(...pts.map((p) => p[0])),
    s: Math.min(...pts.map((p) => p[1])), n: Math.max(...pts.map((p) => p[1])),
  };
}

// ---- de-duplicate: newest wins --------------------------------------------------
const inFootprint = (l, f) => f && l.lon >= f.w && l.lon <= f.e && l.lat >= f.s && l.lat <= f.n;

function sameNameNearby(older, newer) {
  const km = SAME_PLACE_KM[older.kind] ?? 5;
  return newer.some((n) => n.key === older.key && kmBetween(older.lon, older.lat, n.lon, n.lat) <= km);
}

for (let i = 1; i < sources.length; i++) {
  const newer = sources[i];
  for (let j = 0; j < i; j++) {
    const older = sources[j];
    const alive = older.labels.filter((l) => !l.supersededBy);
    const overlap = alive.filter((l) => inFootprint(l, newer.footprint));
    const matched = overlap.filter((l) => sameNameNearby(l, newer.labels));
    const isRevision = newer.doc.coordinateMode !== 'geographic' && older.doc.coordinateMode !== 'geographic' && older.priority === newer.priority && overlap.length >= REVISION_MIN_LABELS && matched.length / overlap.length >= REVISION_SHARE;
    const drop = isRevision ? overlap : alive.filter((l) => sameNameNearby(l, newer.labels));
    for (const l of drop) l.supersededBy = newer.name;
    if (drop.length) {
      console.log(isRevision
        ? `  ↻ ${newer.name} revises ${older.name}: ${matched.length}/${overlap.length} of its labels in the overlap re-appear; dropping all ${drop.length} older labels in ${newer.name}'s footprint`
        : `  ⇄ ${newer.name} supersedes ${drop.length} same-name labels from ${older.name}: ${drop.slice(0, 8).map((l) => l.name).join(', ')}${drop.length > 8 ? ', …' : ''}`);
    }
  }
}

// ---- write -----------------------------------------------------------------------
rmSync(dbPath, { force: true });
const db = new DatabaseSync(dbPath);
db.exec(readFileSync(join(root, 'data/schema.sql'), 'utf8'));
const insert = db.prepare(
  'INSERT INTO places (name, kind, lat, lon, angle, source, src_x, src_y, style, notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
);
let total = 0;
db.exec('BEGIN');
for (const s of sources) {
  const kept = s.labels.filter((l) => !l.supersededBy);
  for (const l of kept) {
    insert.run(l.name, l.kind, +l.lat.toFixed(6), +l.lon.toFixed(6), l.angle ?? null, s.name, l.px ?? null, l.py ?? null,
      l.style ? JSON.stringify(l.style) : null, l.notes ?? null);
  }
  total += kept.length;
  console.log(`  ${s.name}: ${kept.length} kept, ${s.labels.length - kept.length} superseded`);
}
db.exec('COMMIT');
db.close();
console.log(`wrote ${total} places -> ${dbPath}`);

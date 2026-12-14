import { DatabaseSync } from 'node:sqlite';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const radius = Number(process.argv[2] ?? 50);

if (!Number.isFinite(radius) || radius <= 0) {
  throw new Error('Invalid search radius');
}

const db = new DatabaseSync('data/places.sqlite', {
  readOnly: true
});

const priorities = JSON.parse(
  readFileSync('data/source-priorities.json', 'utf8')
);

const rows = db.prepare(`
  SELECT name, kind, lat, lon, source, src_x, src_y
  FROM places
  WHERE kind != 'water'
`).all();

db.close();

const fold = s => s.normalize('NFC')
  .toLowerCase()
  .replace(/[\s.:·'’ʼ\-]/gu, '');

function distance(a, b) {
  const rad = Math.PI / 180;
  const dlat = (b.lat - a.lat) * rad;
  const dlon = (b.lon - a.lon) * rad;

  const h =
    Math.sin(dlat / 2) ** 2 +
    Math.cos(a.lat * rad) *
    Math.cos(b.lat * rad) *
    Math.sin(dlon / 2) ** 2;

  return 6371 * 2 * Math.asin(Math.sqrt(Math.min(1, h)));
}

const groups = new Map();

for (const row of rows) {
  const key = fold(row.name);

  if (!key) continue;

  if (!groups.has(key)) groups.set(key, []);
  groups.get(key).push(row);
}

const candidates = [];

for (const group of groups.values()) {
  for (let i = 0; i < group.length; i++) {
    for (let j = i + 1; j < group.length; j++) {
      const a = group[i];
      const b = group[j];

      const km = distance(a, b);
      if (km > radius) continue;

      const pa = priorities[a.source] ?? 0;
      const pb = priorities[b.source] ?? 0;

      candidates.push({
        name: a.name,
        km: Math.round(km * 100) / 100,
        sameSource: a.source === b.source,
        differentKinds: a.kind !== b.kind,
        preferred: pa > pb ? a : pb > pa ? b : null,
        a,
        b
      });
    }
  }
}

candidates.sort((a, b) => b.km - a.km);

mkdirSync('.cache', { recursive: true });

writeFileSync(
  '.cache/duplicate-audit.json',
  JSON.stringify(candidates, null, 2) + '\n'
);

for (const c of candidates) {
  console.log(
    `${c.km.toFixed(2)} km | ${c.name.replaceAll('\n', ' / ')}`
  );
  console.log(`  ${c.a.source} (${c.a.kind})`);
  console.log(`  ${c.b.source} (${c.b.kind})`);
}

console.log('\nRecords examined:', rows.length);
console.log('Potential duplicate pairs:', candidates.length);
console.log('Cross-source:', candidates.filter(c => !c.sameSource).length);
console.log('Same-source:', candidates.filter(c => c.sameSource).length);
console.log('Different classifications:',
  candidates.filter(c => c.differentKinds).length);

console.log('\nReport: .cache/duplicate-audit.json');
console.log('Database unchanged.');

// Extracts place labels from a layered PSD into data/labels/<slug>.json.
//
// Normally run through `npm run ingest -- build`, which skips PSDs that are
// already up to date. Direct use (always re-extracts):
//
//   node scripts/psd-extract.mjs data/sources/<slug>.json
//
// The source config (hand-maintained) names the PSD, the style→kind rules and
// the control points; the output (generated, don't edit) is the labels file
// that scripts/import-labels.mjs turns into sqlite rows. See docs/psd-ingestion.md.
import { writeFileSync, readFileSync } from 'node:fs';
import { basename, join, dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readPsdText, styleOf, cleanText, classify, colorDist, eachLayer, round } from './lib/psd.mjs';
import { sha256File } from './lib/hash.mjs';
import { buildContinentalLabels } from './lib/continental.mjs';

import { buildHybridLabels } from './lib/hybrid.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');

// Bump whenever a change here would produce different labels from the same
// PSD + config: `ingest build` re-extracts everything extracted by an older version.
export const EXTRACTOR_VERSION = 3; // (warning-only changes don't need a bump)

export async function extractPsd(configPath, { log = console.log } = {}) {
  const slug = basename(configPath, '.json');
  const config = JSON.parse(readFileSync(configPath, 'utf8'));
  if (!config.added) throw new Error(`${configPath}: missing "added" (ISO timestamp; later sources win when deduping)`);
  const todo = (config.kinds ?? []).filter((r) => !['city', 'town', 'neighborhood', 'region', 'water', 'park', 'ignore'].includes(r.kind));
  if (todo.length && !config.continental) throw new Error(`${configPath}: ${todo.length} kinds rule(s) without a valid kind (e.g. ${JSON.stringify(todo[0])}). Set each to city|town|neighborhood|region|water|park|ignore.`);

  const psdPath = join(root, config.psd);
  const sha256 = await sha256File(psdPath);
  const psd = readPsdText(psdPath);

  // ---- walk layers ----------------------------------------------------------
  const labels = [];
  const skipped = { hidden: 0, empty: 0, excluded: 0, ignored: 0 };
  const unclassified = [];
  const rasterized = [];
  const exclude = new Set(config.exclude ?? []);

  if (config.continental) {
    const orthography = JSON.parse(readFileSync(
      join(root, config.continental.orthography), 'utf8'
    ));

    const result = buildContinentalLabels(
      psd, config, orthography
    );

    labels.push(...result.labels);

    log('Continental extraction report:');
    log(JSON.stringify({
      ...result.report,
      unanchored: result.report.unanchored.length
    }, null, 2));

  } else eachLayer(psd, (l, hidden) => {
    if (!l.text) {
      if (!hidden && /\p{L}{3,}/u.test(l.name) && !/^(Layer|image|Background|Shape|Screenshot)\b|copy\b|^\d|_n$/i.test(l.name.trim()))
        rasterized.push({ layer: l.name.trim(), px: round((l.left + l.right) / 2), py: round((l.top + l.bottom) / 2) });
      return;
    }
    if (hidden) { skipped.hidden++; return; }
    const name = cleanText(l.text.text ?? '');
    if (!/\p{L}/u.test(name) || l.right <= l.left) { skipped.empty++; return; }
    if (exclude.has(name)) { skipped.excluded++; return; }
    const style = styleOf(l.text);
    const kind = classify(config.kinds, style);
    if (kind === 'ignore') { skipped.ignored++; return; }
    const label = {
      name, kind,
      px: round((l.left + l.right) / 2), py: round((l.top + l.bottom) / 2), // centre of the rendered text box
      ...(Math.abs(style.angle) >= 1 ? { angle: style.angle } : {}),
      style: { font: style.font, size: style.size, color: style.color },
      layer: l.name.trim(),
    };
    (kind ? labels : unclassified).push(label);
  });

  if (config.hybrid && !config.continental) {
    const result = buildHybridLabels(labels, config, root);
    labels.splice(0, labels.length, ...result.labels);
    log('Hybrid extraction report:');
    log(JSON.stringify(result.report, null, 2));
  }

  // ---- merge stacked duplicates (same text + kind, a few px apart) -----------
  const STACK_PX = config.stackedDuplicatePx ?? 40;
  let stacked = 0;
  for (let i = labels.length - 1; i >= 0; i--) {
    const a = labels[i];
    if (labels.some((b, j) => j < i && b.name === a.name && b.kind === a.kind && Math.hypot(a.px - b.px, a.py - b.py) <= STACK_PX)) {
      labels.splice(i, 1); stacked++;
    }
  }

  // ---- join descriptor labels ("Village") onto the nearest same-style name --
  // Greedy global assignment, closest pairs first, so each name takes at most one
  // descriptor and two descriptors never fight over the same name.
  const joins = [];
  const unjoined = [];
  for (const rule of config.joinToNearest ?? []) {
    const re = new RegExp(`^${rule.text}$`, 'i');
    const descs = labels.filter((l) => re.test(l.name));
    const targets = labels.filter((l) => !re.test(l.name));
    const sameStyle = (a, b) => a.style.font === b.style.font && a.style.color && b.style.color && colorDist(a.style.color, b.style.color) <= 16;
    const pairs = [];
    for (const d of descs) for (const t of targets) {
      const dist = Math.hypot(d.px - t.px, d.py - t.py);
      if (dist <= (rule.maxDistance ?? 200) && sameStyle(d, t)) pairs.push({ d, t, dist });
    }
    pairs.sort((a, b) => a.dist - b.dist);
    const usedD = new Set(), usedT = new Set();
    for (const { d, t, dist } of pairs) {
      if (usedD.has(d) || usedT.has(t) || t.joined) continue;
      usedD.add(d); usedT.add(t);
      joins.push(`${t.name} + ${d.name} (${Math.round(dist)}px)`);
      t.name = (rule.format ?? '{name} {text}').replace('{name}', t.name).replace('{text}', d.name);
      t.joined = d.name;
    }
    for (const d of descs) { if (!usedD.has(d)) unjoined.push(d); labels.splice(labels.indexOf(d), 1); }
  }
  for (const l of labels) if (l.joined) { l.notes = `joined descriptor "${l.joined}"`; delete l.joined; }

  // labels the PSD only has as pixels (rasterized text), added by hand in the config
  for (const x of config.extraLabels ?? []) labels.push({ ...x, layer: null, manual: true });

  // ---- control points: by label name or explicit px -------------------------
  const controlPoints = (config.controlPoints ?? []).map((cp) => {
    if (cp.px != null) return { label: cp.name ?? cp.note ?? `${cp.px},${cp.py}`, ...cp };
    const hits = labels.filter((l) => l.name === cp.name);
    if (hits.length !== 1) throw new Error(`control point "${cp.name}": expected 1 matching label, found ${hits.length}`);
    return { label: cp.name + (cp.note ? ` / ${cp.note}` : ''), px: hits[0].px, py: hits[0].py, lat: cp.lat, lon: cp.lon };
  });

  const out = {
    source: slug,
    generatedBy: `scripts/psd-extract.mjs v${EXTRACTOR_VERSION} — do not edit; change ${relative(root, resolve(configPath))} and re-run`,
    added: config.added,
    ...(config.skipImport ? { skipImport: config.skipImport } : {}),
    image: { file: config.psd, sha256, width: psd.width, height: psd.height },
    controlPoints,
    labels,
  };
  const outPath = join(root, 'data/labels', `${slug}.json`);
  writeFileSync(outPath, JSON.stringify(out, null, 1));

  // ---- report ---------------------------------------------------------------
  const byKind = Object.groupBy(labels, (l) => l.kind);
  log(`  labels: ${labels.length}  ` + Object.entries(byKind).map(([k, v]) => `${k}=${v.length}`).join(' '));
  log(`  skipped: hidden=${skipped.hidden} empty=${skipped.empty} excluded=${skipped.excluded} ignored=${skipped.ignored} stacked-duplicates=${stacked}`);
  if (joins.length) log(`  joined ${joins.length}: ${joins.join('; ')}`);
  if (unjoined.length) log(`  ⚠ ${unjoined.length} descriptors with no same-style name nearby (dropped): ${unjoined.map((d) => `${d.name}@${d.px},${d.py}`).join('; ')}`);
  if (unclassified.length) {
    log(`  ⚠ ${unclassified.length} unclassified (no kind rule matched) — add a rule or exclude:`);
    const g = Object.groupBy(unclassified, (l) => JSON.stringify(l.style));
    for (const [s, ls] of Object.entries(g)) log(`      ${s}  ×${ls.length}: ${ls.slice(0, 5).map((l) => l.name).join(' | ')}`);
  }
  const manual = new Set((config.extraLabels ?? []).map((x) => x.name));
  const flat = rasterized.filter((r) => !manual.has(r.layer));
  if (flat.length) log(`  ⚠ ${flat.length} non-text layers with label-like names (rasterized text?) — not imported: ` + flat.map((r) => `${r.layer} @${r.px},${r.py}`).join('; '));
  if (controlPoints.length < 2) log(`  ⚠ ${controlPoints.length} control points — needs ≥2 (ideally 8+) before it can be imported`);
  log(`  -> ${outPath}`);
  return { slug, sha256, out, outPath, labelCount: labels.length };
}

if (import.meta.main) {
  const configPath = process.argv[2];
  if (!configPath) { console.error('usage: psd-extract.mjs data/sources/<slug>.json'); process.exit(1); }
  await extractPsd(configPath);
}

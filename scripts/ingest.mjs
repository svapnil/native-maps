// PSD ingestion: track which files have been ingested (by SHA-256), set up new
// ones, and rebuild only what changed.
//
//   npm run ingest -- status              every PSD under sources/ and its state
//   npm run ingest -- add <file.psd>      set up a new PSD (refuses duplicates)
//   npm run ingest -- build [--force]     extract what changed, then import
//   npm run ingest -- check <slug>        extract one map + georeference it into a scratch db
//                                         (no ledger / places.sqlite writes; safe in parallel)
//
// See docs/psd-ingestion.md.
import { readdirSync, readFileSync, writeFileSync, existsSync, statSync, rmSync, mkdirSync, copyFileSync } from 'node:fs';
import { basename, dirname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { parseArgs } from 'node:util';
import { extractPsd, EXTRACTOR_VERSION } from './psd-extract.mjs';
import {
  extractPng, PNG_EXTRACTOR_VERSION, pngDimensions
} from './png-extract.mjs';
import { sha256File, sha256Text } from './lib/hash.mjs';
import { loadLedger, saveLedger } from './lib/ledger.mjs';
import { readPsdText, styleClusters, colorDist } from './lib/psd.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SOURCES_DIR = join(root, 'sources');
const CONFIG_DIR = join(root, 'data/sources');
const LABELS_DIR = join(root, 'data/labels');
const rel = (p) => relative(root, p);
const short = (sha) => sha.slice(0, 12);
const now = () => new Date().toISOString().replace(/\.\d+Z$/, 'Z');

const { positionals, values: opts } = parseArgs({
  allowPositionals: true,
  options: { force: { type: 'boolean' }, slug: { type: 'string' }, readd: { type: 'boolean' } },
});
const [cmd, ...rest] = positionals;

// ---- shared state ----------------------------------------------------------------
function loadConfigs() {
  return readdirSync(CONFIG_DIR).filter((f) => f.endsWith('.json')).sort().map((f) => {
    const path = join(CONFIG_DIR, f);
    const text = readFileSync(path, 'utf8');
    return { slug: basename(f, '.json'), path, text, config: JSON.parse(text), configSha: sha256Text(text) };
  });
}

function sourceFile(config) {
  return config.format === 'png'
    ? config.image.file : config.psd;
}

function extractorVersion(config) {
  return config.format === 'png'
    ? PNG_EXTRACTOR_VERSION : EXTRACTOR_VERSION;
}

async function extractSource(configPath) {
  const config = JSON.parse(
    readFileSync(configPath, 'utf8')
  );
  return config.format === 'png'
    ? extractPng(configPath)
    : extractPsd(configPath);
}

async function hashConfigs(configs) {
  for (const c of configs) {
    const psd = join(root, sourceFile(c.config));
    if (!existsSync(psd)) throw new Error(`${rel(c.path)}: Source image not found: ${sourceFile(c.config)}`);
    c.psdPath = psd;
    c.sha256 = await sha256File(psd);
  }
  // the same file configured twice (copy under another name, or same path)
  const bySha = Object.groupBy(configs, (c) => c.sha256);
  const dups = Object.values(bySha).filter((g) => g.length > 1);
  if (dups.length) {
    for (const g of dups) console.error(`✗ the same source image (sha256 ${short(g[0].sha256)}…) is configured ${g.length} times: ${g.map((c) => rel(c.path)).join(', ')}`);
    throw new Error('remove the duplicate config(s) before building');
  }
}

function labelsInfo(slug) {
  const p = join(LABELS_DIR, `${slug}.json`);
  if (!existsSync(p)) return null;
  const d = JSON.parse(readFileSync(p, 'utf8'));
  return { sha256: d.image?.sha256, controlPoints: d.controlPoints?.length ?? 0, labels: d.labels?.length ?? 0 };
}

// why a configured PSD must be (re-)extracted, or null if up to date
function staleReason(c, ledger) {
  const e = ledger.files[c.sha256];
  const out = labelsInfo(c.slug);
  if (!e || e.status !== 'active') {
    const prev = Object.values(ledger.files).find((x) => x.slug === c.slug && x.status === 'active');
    return prev ? 'PSD file changed since last ingest' : 'never ingested';
  }
  if (e.slug !== c.slug) return `file was ingested under the old slug "${e.slug}"`;
  if (!out || out.sha256 !== c.sha256) return 'labels file missing or from another file';
  if (e.configSha !== c.configSha) return 'config changed';
  if (e.extractor !== extractorVersion(c.config)) return `extractor v${e.extractor} → ${extractorVersion(c.config)}`;
  return null;
}

// ---- build ---------------------------------------------------------------------
async function build() {
  const ledger = loadLedger();
  const configs = loadConfigs();
  await hashConfigs(configs);

  let extracted = 0;
  for (const c of configs) {
    const reason = opts.force ? 'forced' : staleReason(c, ledger);
    if (!reason) { console.log(`✓ ${c.slug}: up to date (${short(c.sha256)})`); continue; }
    console.log(`↻ ${c.slug}: ${reason} — extracting ${sourceFile(c.config)}`);
    const { labelCount } = await extractSource(c.path);
    extracted++;
    // an older file for this slug (PSD edited/replaced in place) is now replaced
    for (const [sha, e] of Object.entries(ledger.files))
      if (e.slug === c.slug && sha !== c.sha256 && e.status === 'active') Object.assign(e, { status: 'replaced', replacedBy: c.sha256, replacedAt: now() });
    const prev = ledger.files[c.sha256];
    ledger.files[c.sha256] = {
      slug: c.slug,
      file: sourceFile(c.config),
      bytes: statSync(c.psdPath).size,
      status: 'active',
      firstIngestedAt: prev?.firstIngestedAt ?? now(),
      lastExtractedAt: now(),
      extractor: extractorVersion(c.config),
      configSha: c.configSha,
      labels: labelCount,
    };
  }

  // generated labels whose config was deleted: remove them and mark the file removed
  const slugs = new Set(configs.map((c) => c.slug));
  for (const f of readdirSync(LABELS_DIR).filter((f) => f.endsWith('.json'))) {
    const slug = basename(f, '.json');
    if (slugs.has(slug)) continue;
    const info = labelsInfo(slug);
    rmSync(join(LABELS_DIR, f));
    console.log(`✗ ${slug}: config removed — deleted data/labels/${f}`);
    const e = info?.sha256 && ledger.files[info.sha256];
    if (e && e.status === 'active') Object.assign(e, { status: 'removed', removedAt: now() });
  }
  saveLedger(ledger);
  console.log(`${extracted} extracted, ${configs.length - extracted} up to date\n`);

  const r = spawnSync(process.execPath, [join(root, 'scripts/import-labels.mjs')], { stdio: 'inherit' });
  process.exitCode = r.status;
}

// ---- status ----------------------------------------------------------------------
function findPsds(dir) {
  return readdirSync(dir, { recursive: true }).filter((f) => /\.(psd|png)$/i.test(f)).map((f) => join(dir, f)).sort();
}

async function status() {
  const ledger = loadLedger();
  const configs = loadConfigs();
  for (const c of configs) {
    c.psdPath = join(root, sourceFile(c.config));
    c.sha256 = existsSync(c.psdPath) ? await sha256File(c.psdPath) : null;
  }
  const psds = findPsds(SOURCES_DIR);
  process.stdout.write(`hashing ${psds.length} PSDs (cached after the first run)…\r`);
  const rows = [];
  for (const p of psds) rows.push({ p, sha256: await sha256File(p) });
  const pathsBySha = Object.groupBy(rows, (r) => r.sha256);

  const counts = {};
  const line = (tag, path, msg) => { counts[tag] = (counts[tag] ?? 0) + 1; console.log(`${tag}  ${path}\n      ${msg}`); };
  console.log(' '.repeat(60));
  for (const { p, sha256 } of rows) {
    const path = rel(p);
    const cfg = configs.find((c) => c.sha256 === sha256);
    const e = ledger.files[sha256];
    const twin = pathsBySha[sha256].find((r) => r.p !== p);
    if (cfg && resolve(cfg.psdPath) === resolve(p)) {
      const reason = staleReason(cfg, ledger);
      const info = labelsInfo(cfg.slug);
      const geo = info && info.controlPoints < 2 ? ' — ⚠ needs control points before it is imported' : '';
      if (reason) line('•', path, `configured as "${cfg.slug}", needs build: ${reason}${geo}`);
      else line('✓', path, `ingested as "${cfg.slug}" — ${e.labels} labels, first ${e.firstIngestedAt.slice(0, 10)}, last extracted ${e.lastExtractedAt.slice(0, 10)}${geo}`);
    } else if (cfg) {
      line('=', path, `duplicate: byte-identical to ${sourceFile(cfg.config)} (ingested as "${cfg.slug}") — ignore or delete`);
    } else if (e?.status === 'removed') {
      line('–', path, `was ingested as "${e.slug}", removed ${e.removedAt.slice(0, 10)} — \`ingest add --readd\` to bring it back${twin ? ` (also byte-identical to ${rel(twin.p)})` : ''}`);
    } else if (e?.status === 'replaced') {
      line('–', path, `an older version of "${e.slug}", replaced ${e.replacedAt.slice(0, 10)}${twin ? ` (also byte-identical to ${rel(twin.p)})` : ''}`);
    } else if (twin) {
      line('=', path, `duplicate: byte-identical to ${rel(twin.p)} (neither is configured)`);
    } else {
      line('○', path, 'new — `npm run ingest -- add "' + path + '"`');
    }
  }
  for (const c of configs) if (!c.sha256) line('✗', sourceFile(c.config), `configured as "${c.slug}" but the file is missing`);
  console.log(`\n${Object.entries(counts).map(([k, v]) => `${k} ${v}`).join('   ')}    (✓ ingested · • needs build · = duplicate · – removed/replaced · ○ new · ✗ missing)`);
}

// ---- add ---------------------------------------------------------------------------
const baseName = (p) => basename(p).replace(/\.(psd|png)$/i, '').replace(/(\s*\(\d+\)|\s*\(copy\))+\s*$/i, '').trim();
const slugify = (s) => s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

async function add(file) {
  if (!file) throw new Error('usage: npm run ingest -- add <path/to/file.psd> [--slug name]');
  const psdPath = resolve(file);
  if (!existsSync(psdPath)) throw new Error(`not found: ${file}`);
  if (!/\.(psd|png)$/i.test(psdPath)) throw new Error('only .psd and .png files can be ingested');
  if (!psdPath.startsWith(SOURCES_DIR + sep)) throw new Error(`copy the file into sources/ first (it must live in the project, outside the app bundle): ${file}`);

  const ledger = loadLedger();
  const configs = loadConfigs();
  for (const c of configs) c.sha256 = existsSync(join(root, sourceFile(c.config))) ? await sha256File(join(root, sourceFile(c.config))) : null;
  const sha256 = await sha256File(psdPath);

  // ---- duplicate checks
  const cfg = configs.find((c) => c.sha256 === sha256);
  if (cfg) throw new Error(`already ingested: byte-identical to ${sourceFile(cfg.config)} (config data/sources/${cfg.slug}.json)`);
  const e = ledger.files[sha256];
  if (e?.status === 'active') throw new Error(`already ingested as "${e.slug}" (${e.file})`);
  if (e && !opts.readd) throw new Error(`this file was ingested before as "${e.slug}" and is now ${e.status}; pass --readd to ingest it again`);

  const slug = opts.slug ?? slugify(baseName(psdPath));
  if (!slug) throw new Error('could not derive a slug from the filename; pass --slug');
  if (existsSync(join(CONFIG_DIR, `${slug}.json`))) throw new Error(`data/sources/${slug}.json already exists; pass --slug to pick another name`);

  // ---- likely another version of a map we already have?
  const sameMap = configs.filter((c) => baseName(sourceFile(c.config)) === baseName(psdPath));
  for (const c of sameMap)
    console.log(`ℹ looks like another version of "${c.slug}" (${sourceFile(c.config)}).\n  Both will be imported; the newer "added" wins, and if most of the old map's labels reappear the old map is replaced in the overlap.\n  If this file supersedes it entirely, delete data/sources/${c.slug}.json instead.`);

  if (/\\.png$/i.test(psdPath)) {
    const config = {
      source: slug,
      format: 'png',
      added: now(),
      image: {
        file: rel(psdPath),
        sha256,
        ...pngDimensions(psdPath)
      },
      controlPoints: [],
      extraLabels: []
    };

    const out = join(CONFIG_DIR, `${slug}.json`);
    writeFileSync(
      out, JSON.stringify(config, null, 2) + '\\n'
    );

    console.log(`Created ${rel(out)}`);
    console.log('Add controlPoints and extraLabels.');
    return;
  }

  // ---- survey styles and suggest kinds from already-ingested maps (exact style matches only)
  console.log(`surveying ${rel(psdPath)}…`);
  const psd = readPsdText(psdPath);
  const known = []; // {font,size,color,kind,source}
  for (const f of readdirSync(LABELS_DIR).filter((f) => f.endsWith('.json'))) {
    const d = JSON.parse(readFileSync(join(LABELS_DIR, f), 'utf8'));
    const seen = new Set();
    for (const l of d.labels) {
      const k = `${l.style?.font}|${l.style?.size}|${l.style?.color}|${l.kind}`;
      if (l.style && !seen.has(k)) { seen.add(k); known.push({ ...l.style, kind: l.kind, source: d.source }); }
    }
  }
  const kinds = styleClusters(psd).map((c) => {
    const match = known.find((k) => k.font === c.font && c.size != null && Math.abs(k.size - c.size) <= 0.5 && k.color && c.color && colorDist(k.color, c.color) <= 6);
    return {
      kind: match ? match.kind : 'TODO',
      ...(c.font ? { font: c.font } : {}),
      ...(c.color ? { color: c.color } : {}),
      ...(c.size != null ? { minSize: Math.floor(c.size - 0.5), maxSize: Math.ceil(c.size + 0.5) } : {}),
      count: c.count,
      examples: c.examples,
      ...(match ? { suggestedFrom: match.source } : {}),
    };
  });

  const config = { psd: rel(psdPath), added: now(), kinds, joinToNearest: [], extraLabels: [], controlPoints: [] };
  const out = join(CONFIG_DIR, `${slug}.json`);
  writeFileSync(out, JSON.stringify(config, null, 2) + '\n');

  const todo = kinds.filter((k) => k.kind === 'TODO');
  console.log(`\nwrote ${rel(out)}  (${psd.width}×${psd.height}, sha256 ${short(sha256)}…)`);
  console.log(`  ${kinds.length} text styles: ${kinds.length - todo.length} matched an existing map's style, ${todo.length} TODO`);
  for (const k of kinds) console.log(`    ${k.kind.padEnd(12)} ${String(k.count).padStart(4)}×  ${k.font ?? '?'} ${k.minSize ?? '?'}–${k.maxSize ?? '?'}px [${k.color ?? '?'}]  ${k.examples.slice(0, 3).map((e) => e.replace(/ @[\d,]+$/, '')).join(' | ')}`);
  console.log(`\nnext:
  1. set every "TODO" kind (city|town|neighborhood|region|water|park|ignore); check the suggested ones
  2. add controlPoints (≥8, spread out — see docs/georeferencing.md)
  3. npm run ingest -- build`);
}

// ---- check (one map, isolated) --------------------------------------------------------
async function check(slug) {
  if (!slug) throw new Error('usage: npm run ingest -- check <slug>');
  const configPath = join(CONFIG_DIR, `${slug}.json`);
  if (!existsSync(configPath)) throw new Error(`no config data/sources/${slug}.json`);
  console.log(`extracting ${slug}…`);
  const { outPath } = await extractSource(configPath);
  const dir = join(root, '.cache/check', slug);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(join(dir, 'labels'), { recursive: true });
  const doc = JSON.parse(readFileSync(outPath, 'utf8'));
  delete doc.skipImport; // check georeferencing even for held-back maps
  writeFileSync(join(dir, 'labels', `${slug}.json`), JSON.stringify(doc));
  const db = join(dir, 'places.sqlite');
  console.log('\ngeoreferencing (scratch import, this map only):');
  const r = spawnSync(process.execPath, [join(root, 'scripts/import-labels.mjs'), '--labels-dir', join(dir, 'labels'), '--db', db], { stdio: 'inherit' });
  if (r.status === 0 && existsSync(db)) console.log(`\nscratch db: ${rel(db)}  (query it to spot-check positions; not used by the app)`);
  process.exitCode = r.status;
}

// ---- main ----------------------------------------------------------------------------
try {
  if (cmd === 'build') await build();
  else if (cmd === 'status') await status();
  else if (cmd === 'add') await add(rest[0]);
  else if (cmd === 'check') await check(rest[0]);
  else { console.error('usage: npm run ingest -- status | add <file.psd> [--slug s] [--readd] | check <slug> | build [--force]'); process.exitCode = 1; }
} catch (err) {
  console.error(`✗ ${err.message}`);
  process.exitCode = 1;
}

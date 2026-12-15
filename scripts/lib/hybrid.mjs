import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const key = (name, px, py) =>
  JSON.stringify([name, px, py]);

const settlement = l =>
  ['city', 'town', 'neighborhood'].includes(l.kind);

export function buildHybridLabels(input, config, root) {
  const h = config.hybrid;

  const load = path =>
    JSON.parse(readFileSync(join(root, path), 'utf8'));

  const merges = load(h.merges).groups;
  const orthography = load(h.orthography);
  const dots = load(h.dots);

  const report = {
    input: input.length,
    exactDuplicates: 0,
    mergedGroups: 0,
    mergedComponents: 0,
    skippedGroups: [],
    corrections: 0,
    suppressed: 0,
    anchored: 0,
    fallback: 0,
    output: 0
  };

  const index = new Map();

  for (const l of input) {
    const k = key(l.name, l.px, l.py);

    if (index.has(k)) {
      report.exactDuplicates++;
      continue;
    }

    index.set(k, {
      ...l,
      parts: [{name:l.name, px:l.px, py:l.py}]
    });
  }

  // Apply only explicitly reviewed multilingual groups.
  for (const g of merges) {
    const keys = g.parts.map(p =>
      key(p.name, p.px, p.py));

    const members = keys.map(k => index.get(k));

    if (members.some(m => !m)) {
      report.skippedGroups.push({
        name:g.name, reason:'missing classified member'
      });
      continue;
    }

    const kinds = new Set(members.map(m => m.kind));

    if (kinds.size > 1 &&
        !members.every(settlement)) {
      report.skippedGroups.push({
        name:g.name, reason:'incompatible feature kinds'
      });
      continue;
    }

    const primary = members.find(m => m.kind === 'city')
      ?? members[0];

    const merged = {
      ...primary,
      name:g.name,
      px:members.reduce((s,m)=>s+m.px,0)/members.length,
      py:members.reduce((s,m)=>s+m.py,0)/members.length,
      parts:members.flatMap(m=>m.parts),
      notes:'Reconstructed multilingual label'
    };

    for (const k of keys) index.delete(k);

    index.set(
      key(merged.name, merged.px, merged.py),
      merged
    );

    report.mergedGroups++;
    report.mergedComponents += members.length;
  }

  // Coordinate-specific corrections and suppressions.
  const corrections = new Map(
    (orthography.corrections ?? []).map(c => [
      key(c.original,c.px,c.py), c
    ])
  );

  const suppressed = new Set(
    (orthography.suppress ?? []).map(c =>
      key(c.name,c.px,c.py))
  );

  const labels = [];

  for (const l of index.values()) {
    if (l.parts.some(p =>
      suppressed.has(key(p.name,p.px,p.py)))) {
      report.suppressed++;
      continue;
    }

    for (const p of l.parts) {
      const c = corrections.get(
        key(p.name,p.px,p.py));

      if (c && l.name.includes(c.original)) {
        l.name = l.name.replace(
          c.original,c.corrected);
        report.corrections++;
      }
    }

    // Preserve linguistic variant boundaries when the
    // component sequence exactly reconstructs the label.
    if (l.parts.length > 1) {
      const variants = l.parts.map(p => {
        const c = corrections.get(key(p.name,p.px,p.py));
        return c?.corrected ?? p.name;
      });

      const normalize = s => s.replace(/\s+/g, ' ').trim();

      if (normalize(variants.join(' ')) === normalize(l.name)) {
        l.variants = variants;
        l.name = variants.join('\n');
      }
    }

    labels.push(l);
  }

  // Match only settlement labels to embedded dots.
  // Candidate scores are heuristic, not proof.
  const dotIndex = new Map(dots.map(d => [
    key(d.name,d.originalPx,d.originalPy),d
  ]));

  const edges = [];

  for (const l of labels.filter(settlement)) {
    for (const p of l.parts) {
      const d = dotIndex.get(
        key(p.name,p.px,p.py));

      if (d?.confidence !== 'high') continue;

      const c = d.candidates?.[0];
      if (!c || c.similarity < 0.85) continue;

      edges.push({
        label:l,
        px:c.px,
        py:c.py,
        score:c.score
      });
    }
  }

  edges.sort((a,b)=>b.score-a.score);

  const assigned = new Set();
  const usedDots = [];

  // One detected marker cannot anchor two settlements.
  for (const e of edges) {
    if (assigned.has(e.label)) continue;

    if (usedDots.some(d =>
      Math.hypot(d.px-e.px,d.py-e.py)<=3))
      continue;

    const l = e.label;

    l.textPx = l.px;
    l.textPy = l.py;
    l.px = e.px;
    l.py = e.py;
    l.anchor = 'embedded-dot-proposed';

    assigned.add(l);
    usedDots.push(e);

    report.anchored++;
  }

  for (const l of labels.filter(settlement)) {
    if (!assigned.has(l)) {
      l.anchor = 'text-centre-fallback';
      report.fallback++;
    }
  }

  report.output = labels.length;

  return {labels, report};
}

import {
  eachLayer,
  cleanText,
  styleOf,
  colorDist,
  round
} from './psd.mjs';

export function continentalLayers(psd) {
  const names = [];
  const dots = [];
  const fragments = [];
  const outside = [];

  let id = 0;

  eachLayer(psd, (l, hidden) => {
    if (hidden) return;

    const px = (l.left + l.right) / 2;
    const py = (l.top + l.bottom) / 2;

    const inCanvas =
      px >= 0 && px < psd.width &&
      py >= 0 && py < psd.height;

    if (l.text) {
      const name = cleanText(l.text.text ?? '');
      if (!name.trim()) return;

      const style = styleOf(l.text);

      const item = {
        id: id++,
        name,
        px,
        py,
        left: l.left,
        right: l.right,
        top: l.top,
        bottom: l.bottom,
        style,
        layer: l.name.trim()
      };

      if (!inCanvas) {
        outside.push(item);
        return;
      }

      if (
        ([...name].length <= 2 && style.size < 15)
        || !/\p{L}/u.test(name)
        || /^[\p{M}\p{Lm}\p{Sk}]+$/u.test(name)
      ) {
        fragments.push(item);
        return;
      }

      names.push(item);
      return;
    }

    if (!inCanvas) return;

    const w = l.right - l.left;
    const h = l.bottom - l.top;
    const layer = l.name.trim();

    let type = null;

    if (/^Layer 5 copy\b/i.test(layer) && w === 7 && h === 6)
      type = 'minor';

    else if (/^village dot\b/i.test(layer) && w === 7 && h === 8)
      type = 'village';

    else if (/^smalltown dot\b/i.test(layer) && w === 10 && h === 10)
      type = 'smalltown';

    else if (/^town dot\b/i.test(layer) && w === 11 && h === 11)
      type = 'town';

    if (type) dots.push({ px, py, type, layer });
  });

  return { names, dots, fragments, outside };
}

export function matchSettlementDots(names, dots) {
  const pairs = [];

  for (const n of names) {
    const { font, size, color } = n.style;

    if (!color || colorDist(color, [0,0,0]) > 16)
      continue;

    let allowed = [];

    if (font === 'Roboto-Medium' && size >= 22 && size <= 24)
      allowed = ['town'];

    else if (['Roboto-Regular','DejaVuSans'].includes(font)) {
      if (size >= 19 && size <= 21)
        allowed = ['smalltown'];
      if ([
        'To:giya:sdi: ᏙᎩᏯᏍᏗ',
        'Arachuchi'
      ].includes(n.name)) allowed.push('village');

      else if (size >= 18 && size < 19)
        allowed = ['village'];

      else if (size >= 17 && size < 18)
        allowed = ['minor','village'];

      else if (size >= 14 && size < 17)
        allowed = ['minor'];
    }

    for (const d of dots) {
      if (!allowed.includes(d.type)) continue;

      const edge = Math.hypot(
        Math.max(n.left-d.px, 0, d.px-n.right),
        Math.max(n.top-d.py, 0, d.py-n.bottom)
      );

      if (edge > 30) continue;

      const centre = Math.hypot(n.px-d.px, n.py-d.py);

      pairs.push({
        n, d, edge, centre,
        score: edge + 0.15 * centre
      });
    }
  }

  pairs.sort((a,b) => a.score-b.score);

  const usedNames = new Set();
  const usedDots = new Set();
  const matches = [];

  for (const p of pairs) {
    if (usedNames.has(p.n) || usedDots.has(p.d))
      continue;

    usedNames.add(p.n);
    usedDots.add(p.d);
    matches.push(p);
  }

  return {
    matches,
    unmatchedNames: names.filter(n => !usedNames.has(n)),
    unusedDots: dots.filter(d => !usedDots.has(d))
  };
}

export function buildContinentalLabels(psd, config, orthography) {
  const s = continentalLayers(psd);
  const result = matchSettlementDots(s.names, s.dots);

  const matches = new Map(
    result.matches.map(m => [m.n.id, m])
  );

  const suppressed = new Set();
  const replacements = new Map();
  const unresolved = [];
  const unanchored = [];

  for (const c of orthography.corrections) {
    const hits = s.names.filter(n =>
      n.name === c.original &&
      n.px === c.px &&
      n.py === c.py
    );

    if (hits.length !== 1) {
      unresolved.push(c);
      continue;
    }

    replacements.set(hits[0].id, c.corrected);

    for (const part of c.suppressLayers ?? []) {
      const found = s.names.filter(n =>
        n.name === part.name &&
        n.px === part.px &&
        n.py === part.py
      );

      if (found.length !== 1)
        throw new Error(`Cannot identify component: ${part.name}`);

      suppressed.add(found[0].id);
    }

    if (c.corrected === 'Sdᶻídᶻəl’alič') {
      for (const n of s.names) {
        if (n.name === 'z' &&
            (c.fragmentIds ?? []).includes(n.id))
          suppressed.add(n.id);
      }
    }
  }

  // Collapse the duplicate Tucson spelling consistently.
  for (const n of s.names) {
    if (n.name === 'Cuk Son' &&
        Math.hypot(n.px-10548,n.py-9480) < 100)
      replacements.set(n.id, 'Cuk Ṣon');
  }

  const labels = [];

  for (const n of s.names) {
    if (suppressed.has(n.id)) continue;
    if ((config.exclude ?? []).includes(n.name)) continue;

    const m = matches.get(n.id);
    const { font, size, color, angle } = n.style;

    let kind;

    if (m) {
      kind = ['town','smalltown'].includes(m.d.type)
        ? 'city' : 'town';
    } else if (color &&
               colorDist(color,[77,129,198]) <= 16) {
      kind = 'water';
    } else if (color &&
               colorDist(color,[15,77,15]) <= 16) {
      kind = 'park';
    } else {
      kind = 'region';

      if (color && colorDist(color,[0,0,0]) <= 16) {
        unanchored.push({
          name:n.name, px:n.px, py:n.py, size
        });

        if (size < 16) kind = 'town';
        if (size >= 19) kind = 'city';
      }
    }

    const name = replacements.get(n.id) ?? n.name;

    labels.push({
      name,
      kind,
      px: round(m ? m.d.px : n.px),
      py: round(m ? m.d.py : n.py),
      ...(Math.abs(angle) >= 1 ? {angle} : {}),
      style: {font,size,color},
      layer: n.layer
    });
  }

  return {
    labels,
    report: {
      matched: result.matches.length,
      unusedDots: result.unusedDots.length,
      fragments: s.fragments.length,
      outsideCanvas: s.outside.length,
      correctionsApplied: replacements.size,
      suppressedComponents: suppressed.size,
      unresolvedCorrections: unresolved,
      unanchored
    }
  };
}

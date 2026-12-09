// Shared PSD helpers: parsing text layers, style normalisation, style clusters.
import { readPsd } from 'ag-psd';
import { readFileSync } from 'node:fs';

export const round = (x, n = 1) => Math.round(x * 10 ** n) / 10 ** n;
export const colorDist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

// Parse only layer structure + text (no pixels): fast even for 400 MB files.
export function readPsdText(path) {
  return readPsd(readFileSync(path), { skipLayerImageData: true, skipCompositeImageData: true, skipThumbnail: true });
}

const defined = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && !(typeof v === 'number' && isNaN(v))));

// font, effective size in image px, colour, rotation of a text layer
export function styleOf(text) {
  // multi-run text has no top-level size; use the first run's style
  const s = { ...(text.styleRuns?.[0]?.style ?? {}), ...defined(text.style ?? {}) };
  const [a, b, c, d] = text.transform ?? [1, 0, 0, 1];
  const scale = Math.sqrt(Math.abs(a * d - b * c)); // Photoshop scales text via transform
  const col = s.fillColor ?? {};
  return {
    font: s.font?.name ?? null,
    size: Number.isFinite(s.fontSize) ? round(s.fontSize * scale) : null,
    color: Number.isFinite(col.r) ? [col.r, col.g, col.b].map(Math.round) : null,
    angle: round((Math.atan2(b, a) * 180) / Math.PI), // clockwise degrees, 0 = horizontal
  };
}

// "W Ə N I · K A M Ə K" -> "WƏNI·KAMƏK" (letter-spaced text; 2+ spaces = word gap)
export function cleanText(t) {
  t = t.replace(/[\r\n\u0003]+/g, ' ').trim();
  if (/^(\S ){2,}\S$/.test(t.replace(/ {2,}/g, ' '))) t = t.split(/ {2,}/).map((w) => w.replace(/ /g, '')).join(' ');
  return t.replace(/\s+/g, ' ');
}

// visit every leaf layer with its effective visibility
export function eachLayer(psd, fn) {
  (function walk(layers, groupHidden, path) {
    for (const l of layers ?? []) {
      const hidden = groupHidden || !!l.hidden;
      if (l.children) walk(l.children, hidden, [...path, l.name]);
      else fn(l, hidden, path);
    }
  })(psd.children, false, []);
}

// first rule whose criteria all match; null if none
export function classify(rules, st) {
  for (const r of rules) {
    if (r.font && st.font !== r.font) continue;
    if (r.color && (!st.color || colorDist(st.color, r.color) > (r.tolerance ?? 16))) continue;
    if (r.minSize != null && !(st.size >= r.minSize)) continue;
    if (r.maxSize != null && !(st.size <= r.maxSize)) continue;
    return r.kind;
  }
  return null;
}

// Group visible, non-empty text layers by (font, size, colour).
export function styleClusters(psd) {
  const groups = new Map();
  eachLayer(psd, (l, hidden) => {
    if (!l.text || hidden) return;
    const text = cleanText(l.text.text ?? '');
    if (!/\p{L}/u.test(text)) return;
    const st = styleOf(l.text);
    const key = `${st.font}|${st.size}|${st.color}`;
    if (!groups.has(key)) groups.set(key, { font: st.font, size: st.size, color: st.color, count: 0, examples: [] });
    const g = groups.get(key);
    g.count++;
    // "Name @x,y" — the position lets you crop the composite to see the label in context
    if (g.examples.length < 5 && !g.examples.some((e) => e.startsWith(text + ' @')))
      g.examples.push(`${text} @${Math.round((l.left + l.right) / 2)},${Math.round((l.top + l.bottom) / 2)}`);
  });
  return [...groups.values()].sort((a, b) => b.count - a.count);
}

// Survey a PSD before writing its data/sources/<slug>.json:
// prints text-layer style clusters (to write `kinds` rules) and non-text layers.
//
//   node --max-old-space-size=8192 scripts/psd-inspect.mjs path/to/file.psd
import { readPsd } from 'ag-psd';
import { readFileSync } from 'node:fs';

const psd = readPsd(readFileSync(process.argv[2]), { skipLayerImageData: true, skipCompositeImageData: true, skipThumbnail: true });
console.log(`${psd.width}×${psd.height}`);
const groups = {};
const other = [];
(function walk(layers, path) {
  for (const l of layers ?? []) {
    if (l.children) { walk(l.children, [...path, l.name]); continue; }
    if (!l.text) { other.push(`${l.hidden ? 'H' : ' '} ${[...path, l.name].join(' / ')} [${l.left},${l.top},${l.right},${l.bottom}]`); continue; }
    const s = { ...(l.text.styleRuns?.[0]?.style ?? {}), ...Object.fromEntries(Object.entries(l.text.style ?? {}).filter(([, v]) => v !== undefined)) };
    const [a, b, c, d] = l.text.transform ?? [1, 0, 0, 1];
    const size = Number.isFinite(s.fontSize) ? (s.fontSize * Math.sqrt(Math.abs(a * d - b * c))).toFixed(1) : '?';
    const col = s.fillColor ? [s.fillColor.r, s.fillColor.g, s.fillColor.b].map(Math.round).join(',') : '?';
    const key = `${s.font?.name ?? '?'}  size=${size}  color=[${col}]`;
    const g = (groups[key] ??= { n: 0, hidden: 0, ex: [] });
    g.n++; if (l.hidden) g.hidden++;
    if (g.ex.length < 6 && l.text.text?.trim()) g.ex.push(l.text.text.replace(/\s+/g, ' ').trim());
  }
})(psd.children, []);
console.log('\nTEXT STYLE CLUSTERS (size = effective px in the image)');
for (const [k, v] of Object.entries(groups).sort((a, b) => b[1].n - a[1].n))
  console.log(`${String(v.n).padStart(5)}  (hidden ${v.hidden})  ${k}\n         ${v.ex.join(' | ')}`);
console.log(`\nNON-TEXT LAYERS (${other.length})`);
other.forEach((o) => console.log(o));

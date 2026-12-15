import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { readPsd, writePsdBuffer, initializeCanvas } from 'ag-psd';

initializeCanvas(
  (width, height) => ({
    width,
    height,
    getContext: () => ({
      createImageData: (w, h) => ({
        width: w,
        height: h,
        data: new Uint8ClampedArray(w * h * 4)
      })
    })
  }),
  undefined,
  (width, height) => ({
    width,
    height,
    data: new Uint8ClampedArray(width * height * 4)
  })
);

const PSD_PATH = process.argv[2];
const GAZ_PATH = process.argv[3] || path.join(process.env.HOME, 'Downloads', 'bo-expansion', 'bo-gazetteer.json');
const SOURCE_CFG = 'data/sources/sherqiy-turkistan-k-sir-panjab-bo.json';

if (!PSD_PATH) {
  console.error('Usage: node scripts/bo-psd-expand.mjs <psd-path> [bo-gazetteer.json]');
  process.exit(1);
}
if (!existsSync(PSD_PATH)) {
  console.error(`PSD not found: ${PSD_PATH}`);
  process.exit(1);
}
if (!existsSync(GAZ_PATH)) {
  console.error(`Gazetteer not found: ${GAZ_PATH}`);
  process.exit(1);
}
if (!existsSync(SOURCE_CFG)) {
  console.error(`Source config not found: ${SOURCE_CFG}`);
  process.exit(1);
}

const clone = (x) => structuredClone(x);

const mercY = (lat) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
const fit = (xs, ys) => {
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
  const my = ys.reduce((a, b) => a + b, 0) / ys.length;
  const num = xs.reduce((s, x, i) => s + (x - mx) * (ys[i] - my), 0);
  const den = xs.reduce((s, x) => s + (x - mx) ** 2, 0);
  return { a: num / den, b: my - (num / den) * mx };
};

const cleanText = (t) =>
  (t ?? '')
    .replace(/[\r\n\u0003]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const walk = (layers, fn, parent = null) => {
  for (const layer of layers ?? []) {
    fn(layer, parent);
    if (layer.children) walk(layer.children, fn, layer);
  }
};

const rectOf = (l) => ({
  left: l.left ?? 0,
  top: l.top ?? 0,
  right: l.right ?? 0,
  bottom: l.bottom ?? 0,
});

const overlapArea = (a, b) => {
  const w = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
  const h = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  return w * h;
};

const cfg = JSON.parse(readFileSync(SOURCE_CFG, 'utf8'));
const cps = cfg.controlPoints ?? [];
if (cps.length < 2) {
  console.error('Need control points in source config.');
  process.exit(1);
}

const fx = fit(cps.map((c) => c.px), cps.map((c) => c.lon));
const fy = fit(cps.map((c) => c.py), cps.map((c) => mercY(c.lat)));

const toPxPy = (lat, lon) => [
  (lon - fx.b) / fx.a,
  (mercY(lat) - fy.b) / fy.a,
];

const gaz = JSON.parse(readFileSync(GAZ_PATH, 'utf8'));
const records = (gaz.records ?? [])
  .filter((r) => r.status !== 'review')
  .sort((a, b) => b.lat - a.lat || a.lon - b.lon);

console.log(`Reading PSD: ${PSD_PATH}`);
const psd = readPsd(readFileSync(PSD_PATH), {
  useImageData: true,
  skipThumbnail: true
});

let townTextTemplate = null;
let cityTextTemplate = null;
let dotTemplate = null;
const existingTextStrings = [];
const occupied = [];

walk(psd.children, (l) => {
  const t = cleanText(l.text?.text);
  if (l.text && t) {
    existingTextStrings.push(t);
    occupied.push(rectOf(l));
    if (!townTextTemplate && /Hwa thu'u ku'u/.test(t)) townTextTemplate = clone(l);
    if (!cityTextTemplate && /Spu hreng/.test(t)) cityTextTemplate = clone(l);
  } else if (!dotTemplate && /^town dot\b/i.test(l.name ?? '')) {
    dotTemplate = clone(l);
  }
});

if (!townTextTemplate) {
  console.error("Couldn't find town text template (expected Hwa thu'u ku'u...).");
  process.exit(1);
}
if (!cityTextTemplate) cityTextTemplate = clone(townTextTemplate);
if (!dotTemplate) {
  console.error("Couldn't find a town dot template.");
  process.exit(1);
}

const townInfo = {
  w: (townTextTemplate.right ?? 0) - (townTextTemplate.left ?? 0),
  h: (townTextTemplate.bottom ?? 0) - (townTextTemplate.top ?? 0),
  chars: Math.max(1, [...cleanText(townTextTemplate.text?.text)].length),
  left: townTextTemplate.left ?? 0,
  top: townTextTemplate.top ?? 0,
};
const cityInfo = {
  w: (cityTextTemplate.right ?? 0) - (cityTextTemplate.left ?? 0),
  h: (cityTextTemplate.bottom ?? 0) - (cityTextTemplate.top ?? 0),
  chars: Math.max(1, [...cleanText(cityTextTemplate.text?.text)].length),
  left: cityTextTemplate.left ?? 0,
  top: cityTextTemplate.top ?? 0,
};

const dotW = (dotTemplate.right ?? 0) - (dotTemplate.left ?? 0);
const dotH = (dotTemplate.bottom ?? 0) - (dotTemplate.top ?? 0);

const existingHas = (rec) =>
  existingTextStrings.some((s) => s.toLowerCase().includes(rec.wylie.toLowerCase()) || s.includes(rec.tibetan));

const normalizeTextRuns = (textObj, text) => {
  if (!textObj) return;
  textObj.text = text;
  if (Array.isArray(textObj.styleRuns) && textObj.styleRuns.length) {
    textObj.styleRuns = [{ length: text.length, style: textObj.styleRuns[0].style }];
  }
  if (Array.isArray(textObj.paragraphStyleRuns) && textObj.paragraphStyleRuns.length) {
    textObj.paragraphStyleRuns = [{ length: text.length, style: textObj.paragraphStyleRuns[0].style }];
  }
};

const placeDot = (name, px, py) => {
  const l = clone(dotTemplate);
  delete l.id;
  l.name = `town dot — ${name}`;
  l.left = Math.round(px - dotW / 2);
  l.right = l.left + dotW;
  l.top = Math.round(py - dotH / 2);
  l.bottom = l.top + dotH;
  return l;
};

const placeText = (template, info, name, displayText, px, py) => {
  const layer = clone(template);
  const lines = displayText.split('\r');
  const lineLen = Math.max(...lines.map((x) => [...x].length), 1);
  const charPx = Math.max(4, info.w / info.chars);
  const w = Math.max(70, Math.round(charPx * lineLen * 1.15));
  const h = Math.max(info.h + 10, Math.round(info.h * 1.9));

  const candidates = [];
  for (let r = 0; r <= 32; r += 4) {
    candidates.push(
      { left: px + 5 + r, top: py - h - 8 },
      { left: px + 5 + r, top: py - Math.round(h * 0.55) },
      { left: px + 5 + r, top: py + 6 },
      { left: px - w - 5 - r, top: py - h - 8 },
      { left: px - w - 5 - r, top: py - Math.round(h * 0.55) },
      { left: px - w - 5 - r, top: py + 6 },
      { left: px - Math.round(w / 2), top: py - h - 12 - r },
      { left: px - Math.round(w / 2), top: py + 12 + r }
    );
  }

  let best = null;
  let bestPenalty = Infinity;
  for (const c of candidates) {
    const box = {
      left: Math.round(c.left),
      top: Math.round(c.top),
      right: Math.round(c.left + w),
      bottom: Math.round(c.top + h),
    };

    let penalty = 0;
    if (box.left < 0 || box.top < 0 || box.right > psd.width || box.bottom > psd.height) {
      penalty += 1e12;
    }
    for (const o of occupied) penalty += overlapArea(box, o);
    const dx = ((box.left + box.right) / 2) - px;
    const dy = ((box.top + box.bottom) / 2) - py;
    penalty += (Math.hypot(dx, dy) * 0.2);

    if (penalty < bestPenalty) {
      bestPenalty = penalty;
      best = box;
    }
  }

  layer.name = name;
  const oldLeft = layer.left ?? info.left;
  const oldTop = layer.top ?? info.top;

  layer.left = best.left;
  layer.top = best.top;
  layer.right = best.right;
  layer.bottom = best.bottom;

  normalizeTextRuns(layer.text, displayText);
  delete layer.imageData;
  delete layer.canvas;
  delete layer.id;

  if (Array.isArray(layer.text?.transform) && layer.text.transform.length >= 6) {
    layer.text.transform[4] += (layer.left - oldLeft);
    layer.text.transform[5] += (layer.top - oldTop);
  }

  occupied.push(best);
  return layer;
};

const additions = [];
const skipped = [];
for (const rec of records) {
  rec.wylie = rec.wylie.charAt(0).toUpperCase() + rec.wylie.slice(1);
  if (!rec.wylie || !rec.tibetan || !Number.isFinite(rec.lat) || !Number.isFinite(rec.lon)) {
    skipped.push({ reason: 'bad-record', rec });
    continue;
  }
  if (existingHas(rec)) {
    skipped.push({ reason: 'already-present', rec });
    continue;
  }

  const [px, py] = toPxPy(rec.lat, rec.lon);
  if (!(px >= 0 && px <= psd.width && py >= 0 && py <= psd.height)) {
    skipped.push({ reason: 'outside-canvas', rec });
    continue;
  }

  const displayText = `${rec.wylie}\r${rec.tibetan}`;
  const layerName = `${rec.wylie} ${rec.tibetan}`;
  const template = rec.kind === 'city' ? cityTextTemplate : townTextTemplate;
  const info = rec.kind === 'city' ? cityInfo : townInfo;

  const dot = placeDot(rec.wylie, px, py);
  const text = placeText(template, info, layerName, displayText, px, py);

  additions.push({
    rec,
    dot,
    text,
    px: Math.round(px * 10) / 10,
    py: Math.round(py * 10) / 10,
  });
}


const { createCanvas, GlobalFonts } =
  await import('/tmp/bo-render/node_modules/@napi-rs/canvas/index.js');

GlobalFonts.loadSystemFonts();

if (!GlobalFonts.registerFromPath(
  '/tmp/bo-render/fonts/Roboto.ttf',
  'AtlasRoboto'
)) {
  throw new Error('Roboto registration failed');
}
console.log('Roboto explicitly registered.');

const composite = createCanvas(psd.width, psd.height);
const ctx = composite.getContext('2d');

if (!psd.imageData) {
  throw new Error('Original composite pixels unavailable');
}

const original = ctx.createImageData(psd.width, psd.height);
original.data.set(psd.imageData.data);
ctx.putImageData(original, 0, 0);


const usedBoxes = [];

walk(psd.children, l => {
  if (l.text && !l.hidden) usedBoxes.push(rectOf(l));
});

for (const a of additions) {
  usedBoxes.push({
    left: a.px - 3,
    right: a.px + 3,
    top: a.py - 3,
    bottom: a.py + 3
  });
}

function renderAddition(a) {
  const city = a.rec.kind === 'city';
  const size = city ? 13 : 11;
  const latinFont =
    `${city ? 'bold ' : ''}${size}px "AtlasRoboto"`;
  const tibFont =
    `${size}px "Kailasa", "Noto Sans Tibetan", "Microsoft Himalaya"`;

  const probe = createCanvas(1, 1).getContext('2d');

  probe.font = latinFont;
  const m1 = probe.measureText(a.rec.wylie);

  probe.font = tibFont;
  const m2 = probe.measureText(a.rec.tibetan);

  const w = Math.ceil(Math.max(m1.width, m2.width)) + 4;
  const h = Math.ceil(size * 2.15) + 4;

  const c = createCanvas(w, h);
  const t = c.getContext('2d');

  t.textAlign = 'center';
  t.textBaseline = 'middle';
  t.fillStyle = '#222222';
  t.strokeStyle = 'rgba(255,255,255,0.85)';
  t.lineWidth = 0.8;

  t.font = latinFont;
  t.strokeText(a.rec.wylie, w/2, size/2 + 1);
  t.fillText(a.rec.wylie, w/2, size/2 + 1);

  t.font = tibFont;
  t.strokeText(a.rec.tibetan, w/2, size*1.6 + 1);
  t.fillText(a.rec.tibetan, w/2, size*1.6 + 1);

  const x = a.px;
  const y = a.py;

  let best = null;
  let bestScore = Infinity;

  for (let gap = 3; gap <= 18; gap += 3) {
    const above = [x-w/2, y-h-gap];
    const below = [x-w/2, y+gap];
    const preferAbove = Math.round(x+y) % 2 === 0;

    const candidates = [
      ...(preferAbove ? [above, below] : [below, above]),
      [x+gap, y-h/2],
      [x-w-gap, y-h/2],
      [x+gap, y-h],
      [x-w-gap, y-h],
      [x+gap, y],
      [x-w-gap, y]
    ];

    for (const [lx, ly] of candidates) {
      const box = {
        left: Math.round(lx),
        top: Math.round(ly),
        right: Math.round(lx)+w,
        bottom: Math.round(ly)+h
      };

      if (
        box.left < 0 || box.top < 0 ||
        box.right > psd.width ||
        box.bottom > psd.height
      ) continue;

      let collision = 0;

      for (const other of usedBoxes) {
        collision += overlapArea(box, other);
      }

      const vertical = Math.abs(lx + w/2 - x) < 1;
      const score = collision * 1000 + gap + (vertical ? 0 : 8);

      if (score < bestScore) {
        bestScore = score;
        best = box;
      }
    }

    if (bestScore === gap) break;
  }

  if (!best) {
    const lx = Math.max(0, Math.min(psd.width-w, Math.round(x+3)));
    const ly = Math.max(0, Math.min(psd.height-h, Math.round(y-h/2)));
    best = {
      left: lx, top: ly,
      right: lx+w, bottom: ly+h
    };
  }

  const dx = best.left - a.text.left;
  const dy = best.top - a.text.top;

  if (a.text.text?.transform?.length >= 6) {
    a.text.text.transform[4] += dx;
    a.text.text.transform[5] += dy;
  }

  Object.assign(a.text, best);
  a.text.imageData = t.getImageData(0, 0, w, h);
  usedBoxes.push(best);

  if (a.dot.imageData) {
    const d = a.dot.imageData;
    const dc = createCanvas(d.width, d.height);
    const dg = dc.getContext('2d');
    const pixels = dg.createImageData(d.width, d.height);
    pixels.data.set(d.data);
    dg.putImageData(pixels, 0, 0);
    ctx.drawImage(dc, a.dot.left, a.dot.top);
  } else {
    ctx.beginPath();
    ctx.arc(x, y, 2.5, 0, Math.PI*2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#555555';
    ctx.lineWidth = 1;
    ctx.stroke();
  }

  ctx.drawImage(c, best.left, best.top);
}

for (const a of additions) renderAddition(a);

psd.imageData = ctx.getImageData(
  0, 0, psd.width, psd.height
);

if (psd.imageResources) {
  delete psd.imageResources.thumbnail;
  delete psd.imageResources.thumbnailRaw;
}

const previewPath = path.join(
  path.dirname(PSD_PATH),
  'Boe-balanced-preview.png'
);

writeFileSync(previewPath, composite.toBuffer('image/png'));
console.log(`Rendered preview: ${previewPath}`);

const group = {
  name: `Bö auto-additions ${new Date().toISOString().slice(0, 10)}`,
  opened: true,
  children: [],
};

for (const a of additions) {
  group.children.push(a.dot, a.text);
}

psd.children = psd.children ?? [];
psd.children.push(group);

const outPath = path.join(
  path.dirname(PSD_PATH),
  path.basename(PSD_PATH, '.psd') + ' - Bö balanced.psd'
);

console.log(`Adding ${additions.length} new Bö settlements`);
console.log(`Skipping ${skipped.length} records`);
for (const a of additions.slice(0, 12)) {
  console.log(`  + ${a.rec.wylie} @ ${a.px},${a.py}`);
}

writeFileSync(outPath, writePsdBuffer(psd, {
  invalidateTextLayers: false,
  generateThumbnail: false
}));
console.log(`\nWrote: ${outPath}`);

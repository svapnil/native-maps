// Render a crop of a PSD's flattened composite to PNG, to see labels in context.
//
//   npm run psd:crop -- <file.psd> <centerX> <centerY> [width=800] [height=500] [out.png]
//
// Reads the composite image Photoshop stores in the file (no layer pixels), so it
// always matches the PSD exactly. Output defaults to .cache/crops/. Uses macOS
// `sips` to turn the raw crop into PNG.
import { readPsd, initializeCanvas } from 'ag-psd';
import { readFileSync, writeFileSync, mkdirSync, rmSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const [file, cx, cy, w = 800, h = 500, outArg] = process.argv.slice(2);
if (!file || cx == null || cy == null) { console.error('usage: psd-crop.mjs <file.psd> <centerX> <centerY> [width] [height] [out.png]'); process.exit(1); }

// One crop at a time across processes: decoding a large composite needs ~3 GB.
const lock = join(root, '.cache/crop.lock');
mkdirSync(join(root, '.cache'), { recursive: true });
for (let waited = 0; ; waited += 250) {
  try { mkdirSync(lock); break; } catch {
    try { if (Date.now() - statSync(lock).mtimeMs > 120_000) rmSync(lock, { recursive: true, force: true }); } catch {} // stale
    if (waited === 0) console.error('waiting for another crop to finish…');
    await new Promise((r) => setTimeout(r, 250));
  }
}
const unlock = () => rmSync(lock, { recursive: true, force: true });
process.on('exit', unlock);

// raw pixel buffers are all we need; no real canvas in Node
initializeCanvas(() => { throw new Error('no canvas'); }, (width, height) => ({ width, height, data: new Uint8ClampedArray(width * height * 4) }));
const psd = readPsd(readFileSync(file), {
  skipLayerImageData: true, skipThumbnail: true, useImageData: true,
  totalMemoryLimit: 6 * 1024 ** 3, // ag-psd's default 2 GB is less than the largest composite (26400×19000 RGBA)
});
const img = psd.imageData;
if (!img) { console.error('this PSD has no stored composite (saved without "Maximize Compatibility")'); process.exit(2); }

const W = +w, H = +h;
const x0 = Math.max(0, Math.min(img.width - W, Math.round(+cx - W / 2)));
const y0 = Math.max(0, Math.min(img.height - H, Math.round(+cy - H / 2)));

// 24-bit BMP (bottom-up BGR rows padded to 4 bytes), composited over white
const rowSize = Math.ceil((W * 3) / 4) * 4;
const bmp = Buffer.alloc(54 + rowSize * H);
bmp.write('BM', 0); bmp.writeUInt32LE(bmp.length, 2); bmp.writeUInt32LE(54, 10);
bmp.writeUInt32LE(40, 14); bmp.writeInt32LE(W, 18); bmp.writeInt32LE(H, 22);
bmp.writeUInt16LE(1, 26); bmp.writeUInt16LE(24, 28); bmp.writeUInt32LE(rowSize * H, 34);
for (let y = 0; y < H; y++) {
  const row = 54 + (H - 1 - y) * rowSize;
  for (let x = 0; x < W; x++) {
    const i = ((y0 + y) * img.width + (x0 + x)) * 4;
    const a = img.data[i + 3] / 255, blend = (c) => Math.round(c * a + 255 * (1 - a));
    bmp[row + x * 3] = blend(img.data[i + 2]); bmp[row + x * 3 + 1] = blend(img.data[i + 1]); bmp[row + x * 3 + 2] = blend(img.data[i]);
  }
}
const out = resolve(outArg ?? join(root, '.cache/crops', `${basename(file, '.psd').replace(/[^\p{L}\p{N}]+/gu, '_')}_${Math.round(+cx)}_${Math.round(+cy)}.png`));
mkdirSync(dirname(out), { recursive: true });
const tmp = out.replace(/\.png$/, '.bmp');
writeFileSync(tmp, bmp);
execFileSync('sips', ['-s', 'format', 'png', tmp, '--out', out], { stdio: 'ignore' });
execFileSync('rm', [tmp]);
console.log(`${out}  (${W}×${H} at ${x0},${y0} of ${img.width}×${img.height})`);

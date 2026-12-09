// SHA-256 of a file, cached by (path, size, mtime) in .cache/sha256.json so
// repeated status/build runs don't re-read gigabytes of PSDs.
import { createHash } from 'node:crypto';
import { createReadStream, readFileSync, writeFileSync, mkdirSync, statSync, renameSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const cachePath = join(root, '.cache/sha256.json');
let cache;
const load = () => (cache ??= (() => { try { return JSON.parse(readFileSync(cachePath, 'utf8')); } catch { return {}; } })());

export async function sha256File(path) {
  const abs = resolve(path);
  const { size, mtimeMs } = statSync(abs);
  const hit = load()[abs];
  if (hit && hit.size === size && hit.mtimeMs === mtimeMs) return hit.sha256;
  const h = createHash('sha256');
  for await (const chunk of createReadStream(abs)) h.update(chunk);
  const sha256 = h.digest('hex');
  load()[abs] = { size, mtimeMs, sha256 };
  // other processes may be writing too: merge with what's on disk, write atomically
  let disk = {};
  try { disk = JSON.parse(readFileSync(cachePath, 'utf8')); } catch {}
  cache = { ...disk, ...cache };
  mkdirSync(dirname(cachePath), { recursive: true });
  const tmp = `${cachePath}.${process.pid}.tmp`;
  writeFileSync(tmp, JSON.stringify(cache, null, 1));
  renameSync(tmp, cachePath);
  return sha256;
}

export const sha256Text = (s) => createHash('sha256').update(s).digest('hex');

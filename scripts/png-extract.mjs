import {
  openSync, readSync, closeSync,
  readFileSync, writeFileSync
} from 'node:fs';

import {
  basename, dirname, join, relative, resolve
} from 'node:path';

import { fileURLToPath } from 'node:url';
import { sha256File } from './lib/hash.mjs';

const root = join(
  dirname(fileURLToPath(import.meta.url)), '..'
);

export const PNG_EXTRACTOR_VERSION = 'png-1';

export function pngDimensions(path) {
  const fd = openSync(path, 'r');
  const header = Buffer.alloc(24);

  try {
    if (readSync(fd, header, 0, 24, 0) !== 24)
      throw new Error('Incomplete PNG header');
  } finally {
    closeSync(fd);
  }

  if (
    header.subarray(0, 8).toString('hex') !==
      '89504e470d0a1a0a' ||
    header.subarray(12, 16).toString() !== 'IHDR'
  ) {
    throw new Error(`Invalid PNG: ${path}`);
  }

  return {
    width: header.readUInt32BE(16),
    height: header.readUInt32BE(20)
  };
}

export async function extractPng(configPath) {
  const config = JSON.parse(
    readFileSync(configPath, 'utf8')
  );

  const slug = basename(configPath, '.json');
  const imagePath = join(root, config.image.file);
  const sha256 = await sha256File(imagePath);
  const dimensions = pngDimensions(imagePath);

  if (config.image.sha256 &&
      config.image.sha256 !== sha256)
    throw new Error(
      `${slug}: PNG changed; verify calibration`
    );

  const kinds = new Set([
    'city', 'town', 'neighborhood',
    'region', 'water', 'park'
  ]);

  const labels = (config.extraLabels ?? []).map(l => {
    if (!l.name || !kinds.has(l.kind))
      throw new Error(`Invalid label: ${JSON.stringify(l)}`);

    if (!Number.isFinite(l.px) ||
        !Number.isFinite(l.py) ||
        l.px < 0 || l.py < 0 ||
        l.px > dimensions.width ||
        l.py > dimensions.height)
      throw new Error(`Invalid pixel anchor: ${l.name}`);

    return { ...l, layer: null, manual: true };
  });

  const controlPoints = (
    config.controlPoints ?? []
  ).map(cp => {
    for (const k of ['px', 'py', 'lat', 'lon'])
      if (!Number.isFinite(cp[k]))
        throw new Error(`Invalid control point: ${k}`);

    return {
      label: cp.label ?? cp.name ?? cp.note ??
        `${cp.px},${cp.py}`,
      ...cp
    };
  });

  const out = {
    source: slug,
    generatedBy:
      `scripts/png-extract.mjs ${PNG_EXTRACTOR_VERSION}`,
    added: config.added,
    format: 'png',
    ...(config.skipImport
      ? { skipImport: config.skipImport } : {}),
    image: {
      file: config.image.file,
      sha256,
      ...dimensions
    },
    controlPoints,
    labels
  };

  const outPath = join(
    root, 'data/labels', `${slug}.json`
  );

  writeFileSync(
    outPath, JSON.stringify(out, null, 1) + '\n'
  );

  console.log(
    `  PNG: ${dimensions.width}×${dimensions.height}`
  );
  console.log(`  Labels: ${labels.length}`);
  console.log(`  Control points: ${controlPoints.length}`);
  console.log(`  -> ${relative(root, outPath)}`);

  return {
    slug, sha256, out, outPath,
    labelCount: labels.length
  };
}

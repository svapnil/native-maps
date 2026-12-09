// data/ingested.json — the record of every PSD we've ingested, keyed by the
// file's SHA-256 (so renames/moves/copies are recognised). Committed to git.
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
export const ledgerPath = join(root, 'data/ingested.json');

export function loadLedger() {
  try { return JSON.parse(readFileSync(ledgerPath, 'utf8')); } catch { return { files: {} }; }
}
export function saveLedger(ledger) {
  // stable order: by first ingestion
  const files = Object.fromEntries(Object.entries(ledger.files).sort((a, b) => a[1].firstIngestedAt.localeCompare(b[1].firstIngestedAt)));
  writeFileSync(ledgerPath, JSON.stringify({ about: 'PSDs ingested into data/labels, keyed by sha256. Maintained by scripts/ingest.mjs.', files }, null, 2) + '\n');
}

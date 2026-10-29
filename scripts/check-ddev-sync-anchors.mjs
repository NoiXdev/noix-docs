// Fails when an anchor the ddev-sync engine links to has no heading on the
// troubleshooting page. The engine prints `More: <page>#<slug>` after its
// errors; a renamed heading would turn every such link into a dead anchor.
//
// The slug list is a copy of AREAS and ENTRIES in the engine's
// src/ddev_sync/docs.py. The slug rule is the GitHub-style one the engine
// documents: lowercase, drop everything but a-z, 0-9, space and "-", then
// turn each space into "-".
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = new URL('..', import.meta.url);
const read = (path) => readFileSync(fileURLToPath(new URL(path, root)), 'utf8');

export const slugify = (heading) =>
  heading
    .toLowerCase()
    .replace(/[^a-z0-9 -]/g, '')
    .replace(/ /g, '-');

const { areas, entries } = JSON.parse(read('src/data/ddev-sync-doc-slugs.json'));
const expected = [...areas, ...entries];

const page = read('src/content/docs/ddev-sync/reference/troubleshooting.md');
const found = [];
let inFence = false;
for (const line of page.split('\n')) {
  if (/^\s*(```|~~~)/.test(line)) inFence = !inFence;
  if (inFence) continue;
  const match = /^(#{2,3})\s+(.+?)\s*#*\s*$/.exec(line);
  if (match) found.push(slugify(match[2]));
}

const seen = new Set();
const duplicates = new Set();
for (const slug of found) {
  if (seen.has(slug)) duplicates.add(slug);
  seen.add(slug);
}
const missing = expected.filter((slug) => !seen.has(slug));

if (missing.length > 0 || duplicates.size > 0) {
  for (const slug of missing) console.error(`ddev-sync anchor missing on the troubleshooting page: #${slug}`);
  for (const slug of duplicates) console.error(`ddev-sync anchor occurs twice on the troubleshooting page: #${slug}`);
  process.exit(1);
}
console.log(`all ${expected.length} ddev-sync anchors present`);

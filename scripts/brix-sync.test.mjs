import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runSync } from './brix-sync.mjs';

const SCRIPT = fileURLToPath(new URL('./brix-sync.mjs', import.meta.url));

const family = (name, group, extra = {}) => ({
  schema: 1,
  family: name,
  title: name.charAt(0).toUpperCase() + name.slice(1),
  group,
  summary: `The ${name} summary.`,
  playground: { vue: `/${name}`, react: null },
  vue: { package: 'v', importPath: 'v', peers: [], components: [], types: [] },
  react: null,
  ...extra,
});

const CATALOGUE = `export const catalogue = [
  { title: 'Foundations', pages: true, entries: [shipped('Overview', 'overview')] },
  {
    title: 'Controls',
    entries: [shipped('Switch', 'switch'), shipped('Filter', 'filter-route'), shipped('Input', 'input'), shipped('Rating', 'rating')],
  },
  { title: 'Display', entries: [shipped('Badge', 'badge')] },
];
`;

const ROUTES = `export const routes = [
  { path: '/', name: 'overview' },
  { path: '/switch', name: 'switch' },
  { path: '/filter-menu', name: 'filter-route' },
  { path: '/input', name: 'input' },
  { path: '/badge', name: 'badge' },
  { path: '/rating', name: 'rating' },
];
`;

/** A brix checkout with its playground catalogue, and an empty docs root. */
function fixture({ withCatalogue = true } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'brix-sync-'));
  const api = join(dir, 'brix', 'docs', 'api');
  mkdirSync(api, { recursive: true });
  if (withCatalogue) {
    const src = join(dir, 'brix', 'apps', 'playground', 'src');
    mkdirSync(src, { recursive: true });
    writeFileSync(join(src, 'catalogue.ts'), CATALOGUE);
    writeFileSync(join(src, 'routes.ts'), ROUTES);
  }
  const root = join(dir, 'docs');
  mkdirSync(root);
  const put = (data) => writeFileSync(join(api, `${data.family}.json`), `${JSON.stringify(data, null, 2)}\n`);
  put(family('badge', 'Display'));
  put(family('input', 'Controls'));
  put(family('switch', 'Controls'));
  put(family('filter-check-menu', 'Controls', { playground: { vue: '/filter-menu', react: null } }));
  return { dir, api, root, put, done: () => rmSync(dir, { recursive: true, force: true }) };
}

const quiet = () => {
  const lines = [];
  return { lines, log: (line) => lines.push(line) };
};
const dataFile = (root, name) => join(root, 'src', 'data', 'brix', 'api', `${name}.json`);
const pageFile = (root, name) => join(root, 'src', 'content', 'docs', 'brix', 'components', `${name}.mdx`);
const sidebar = (root) => JSON.parse(readFileSync(join(root, 'src', 'data', 'brix', 'sidebar.json'), 'utf8'));

test('copies every family file byte for byte', () => {
  const f = fixture();
  try {
    const { log } = quiet();
    assert.equal(runSync({ from: f.api, root: f.root, log }), 0);
    for (const name of ['badge', 'input', 'switch', 'filter-check-menu']) {
      assert.equal(readFileSync(dataFile(f.root, name), 'utf8'), readFileSync(join(f.api, `${name}.json`), 'utf8'));
    }
  } finally {
    f.done();
  }
});

test('refuses a file whose schema is not 1 and writes nothing', () => {
  const f = fixture();
  try {
    f.put(family('rating', 'Controls', { schema: 2 }));
    const q = quiet();
    assert.equal(runSync({ from: f.api, root: f.root, log: q.log }), 1);
    assert.match(q.lines.join('\n'), /rating.*schema/);
    assert.equal(existsSync(dataFile(f.root, 'badge')), false);
  } finally {
    f.done();
  }
});

test('refuses a family with an empty summary, naming it', () => {
  const f = fixture();
  try {
    f.put(family('rating', 'Controls', { summary: '' }));
    const q = quiet();
    assert.equal(runSync({ from: f.api, root: f.root, log: q.log }), 1);
    assert.match(q.lines.join('\n'), /rating.*summary/);
  } finally {
    f.done();
  }
});

test('--check exits 1 before a sync and 0 right after it', () => {
  const f = fixture();
  try {
    const run = (...args) =>
      spawnSync(process.execPath, [SCRIPT, '--from', f.api, '--root', f.root, ...args], { encoding: 'utf8' });
    const before = run('--check');
    assert.equal(before.status, 1);
    assert.equal(existsSync(dataFile(f.root, 'badge')), false, '--check writes nothing');
    assert.equal(run().status, 0);
    assert.equal(run('--check').status, 0);
    f.put(family('badge', 'Display', { summary: 'A changed summary.' }));
    const stale = run('--check');
    assert.equal(stale.status, 1);
    assert.match(stale.stdout + stale.stderr, /badge/);
  } finally {
    f.done();
  }
});

test('a new family gets a page with its title, summary and order', () => {
  const f = fixture();
  try {
    runSync({ from: f.api, root: f.root, log: quiet().log });
    const page = readFileSync(pageFile(f.root, 'switch'), 'utf8');
    assert.match(page, /^---\ntitle: Switch\ndescription: The switch summary\.\nsidebar:\n {2}order: 1\n---\n/);
    assert.match(page, /import BrixApi from '..\/..\/..\/..\/components\/brix\/BrixApi.astro';/);
    assert.match(page, /<BrixApi family="switch" \/>/);
  } finally {
    f.done();
  }
});

test('an existing page whose frontmatter matches the data is left alone', () => {
  const f = fixture();
  try {
    runSync({ from: f.api, root: f.root, log: quiet().log });
    const own = '---\ntitle: Switch\ndescription: The switch summary.\nsidebar:\n  order: 1\n---\n\n## Notes\n\nHand-written.\n';
    writeFileSync(pageFile(f.root, 'switch'), own);
    runSync({ from: f.api, root: f.root, log: quiet().log });
    assert.equal(readFileSync(pageFile(f.root, 'switch'), 'utf8'), own);
  } finally {
    f.done();
  }
});

test('a family that appeared is named', () => {
  const f = fixture();
  try {
    runSync({ from: f.api, root: f.root, log: quiet().log });
    f.put(family('rating', 'Controls'));
    const q = quiet();
    runSync({ from: f.api, root: f.root, log: q.log });
    assert.match(q.lines.join('\n'), /appeared: rating/);
    assert.equal(existsSync(pageFile(f.root, 'rating')), true);
  } finally {
    f.done();
  }
});

test('a vanished family is reported, its page kept and --check keeps failing', () => {
  const f = fixture();
  try {
    runSync({ from: f.api, root: f.root, log: quiet().log });
    rmSync(join(f.api, 'badge.json'));
    const q = quiet();
    runSync({ from: f.api, root: f.root, log: q.log });
    const out = q.lines.join('\n');
    assert.match(out, /vanished: badge/);
    assert.match(out, /badge\.mdx/);
    assert.equal(existsSync(pageFile(f.root, 'badge')), true, 'the page is never deleted');
    assert.equal(existsSync(dataFile(f.root, 'badge')), false);
    const c = quiet();
    assert.equal(runSync({ from: f.api, root: f.root, check: true, log: c.log }), 1);
    assert.match(c.lines.join('\n'), /badge/);
  } finally {
    f.done();
  }
});

test('the sidebar follows the playground catalogue', () => {
  const f = fixture();
  try {
    runSync({ from: f.api, root: f.root, log: quiet().log });
    assert.deepEqual(sidebar(f.root), [
      { label: 'Controls', items: ['switch', 'filter-check-menu', 'input'] },
      { label: 'Display', items: ['badge'] },
    ]);
    assert.match(readFileSync(pageFile(f.root, 'badge'), 'utf8'), /order: 4\n/);
  } finally {
    f.done();
  }
});

test('without a catalogue the stored sidebar order is kept and a newcomer is appended to its group', () => {
  const f = fixture({ withCatalogue: false });
  try {
    mkdirSync(join(f.root, 'src', 'data', 'brix'), { recursive: true });
    writeFileSync(
      join(f.root, 'src', 'data', 'brix', 'sidebar.json'),
      JSON.stringify([
        { label: 'Display', items: ['badge'] },
        { label: 'Controls', items: ['switch', 'input'] },
      ]),
    );
    runSync({ from: f.api, root: f.root, log: quiet().log });
    assert.deepEqual(sidebar(f.root), [
      { label: 'Display', items: ['badge'] },
      { label: 'Controls', items: ['switch', 'input', 'filter-check-menu'] },
    ]);
  } finally {
    f.done();
  }
});

test('a changed summary updates the description and keeps the body and other keys', () => {
  const f = fixture();
  try {
    runSync({ from: f.api, root: f.root, log: quiet().log });
    const own = '---\ntitle: Switch\ndescription: The switch summary.\nsidebar:\n  order: 1\n  badge: New\ntableOfContents: false\n---\n\nimport BrixApi from \'x\';\n\n<BrixApi family="switch" />\n\n## Notes\n\nHand-written.\n';
    writeFileSync(pageFile(f.root, 'switch'), own);
    f.put(family('switch', 'Controls', { summary: 'A new `summary`: with a colon.' }));
    const c = quiet();
    assert.equal(runSync({ from: f.api, root: f.root, check: true, log: c.log }), 1);
    assert.match(c.lines.join('\n'), /page frontmatter differs: switch/);
    const q = quiet();
    assert.equal(runSync({ from: f.api, root: f.root, log: q.log }), 0);
    assert.match(q.lines.join('\n'), /page frontmatter updated: switch/);
    assert.equal(
      readFileSync(pageFile(f.root, 'switch'), 'utf8'),
      own.replace('description: The switch summary.', 'description: "A new summary: with a colon."'),
    );
    assert.equal(runSync({ from: f.api, root: f.root, check: true, log: quiet().log }), 0);
  } finally {
    f.done();
  }
});

test('a re-sync with nothing changed writes nothing', () => {
  const f = fixture();
  try {
    runSync({ from: f.api, root: f.root, log: quiet().log });
    const files = [pageFile(f.root, 'badge'), dataFile(f.root, 'badge'), join(f.root, 'src', 'data', 'brix', 'sidebar.json')];
    const past = new Date('2020-01-01T00:00:00Z');
    for (const file of files) utimesSync(file, past, past);
    const q = quiet();
    assert.equal(runSync({ from: f.api, root: f.root, log: q.log }), 0);
    assert.match(q.lines.join('\n'), /nothing changed/);
    for (const file of files) assert.equal(statSync(file).mtimeMs, past.getTime(), file);
  } finally {
    f.done();
  }
});

test('an unreadable file is refused and nothing is written', () => {
  const f = fixture();
  try {
    writeFileSync(join(f.api, 'rating.json'), '{ not json');
    const q = quiet();
    assert.equal(runSync({ from: f.api, root: f.root, log: q.log }), 1);
    assert.match(q.lines.join('\n'), /rating: not valid JSON/);
    assert.deepEqual(readdirSync(f.root), []);
  } finally {
    f.done();
  }
});

test('a family name that is not a slug is refused, naming the file', () => {
  const f = fixture();
  try {
    writeFileSync(join(f.api, 'Bad"name.json'), JSON.stringify(family('Bad"name', 'Controls')));
    const q = quiet();
    assert.equal(runSync({ from: f.api, root: f.root, log: q.log }), 1);
    assert.match(q.lines.join('\n'), /Bad"name\.json/);
    assert.deepEqual(readdirSync(f.root), []);
  } finally {
    f.done();
  }
});

test('a family the catalogue has no place for fails the run', () => {
  const f = fixture();
  try {
    f.put(family('keycap', 'Display'));
    const q = quiet();
    assert.equal(runSync({ from: f.api, root: f.root, log: q.log }), 1);
    assert.match(q.lines.join('\n'), /no place for: keycap/);
    assert.deepEqual(readdirSync(f.root), []);
  } finally {
    f.done();
  }
});

test('--from without a value is refused', () => {
  const f = fixture();
  try {
    const r = spawnSync(process.execPath, [SCRIPT, '--root', f.root, '--from'], { encoding: 'utf8' });
    assert.equal(r.status, 2);
    assert.match(r.stderr, /--from needs a path/);
  } finally {
    f.done();
  }
});

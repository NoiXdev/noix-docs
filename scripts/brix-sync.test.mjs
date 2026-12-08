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
  vue: { package: 'v', importPath: 'v', peers: [], components: [], types: [], example: null },
  react: null,
  ...extra,
});

const reference = (extra = {}) => ({
  schema: 1,
  title: 'Functions',
  summary: 'The functions the packages export beside their `components`.',
  vue: {
    package: 'v',
    groups: [
      {
        id: 'labels',
        title: 'Labels',
        family: null,
        importPath: 'v',
        entries: [{ name: 'useUiLabels', kind: 'hook', signature: '() => UiLabels', value: null, description: 'The labels.' }],
        types: [],
      },
    ],
  },
  react: { package: 'r', groups: [] },
  core: {
    package: 'c',
    groups: [
      {
        id: 'page-size',
        title: 'Page size',
        family: null,
        importPath: 'c',
        entries: [{ name: 'PAGE_SIZES', kind: 'constant', signature: 'readonly number[]', value: null, description: 'The sizes.' }],
        types: [],
      },
    ],
  },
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
  const putReference = (data) => {
    mkdirSync(join(api, 'reference'), { recursive: true });
    writeFileSync(join(api, 'reference', 'functions.json'), `${JSON.stringify(data, null, 2)}\n`);
  };
  putReference(reference());
  return { dir, api, root, put, putReference, done: () => rmSync(dir, { recursive: true, force: true }) };
}

const quiet = () => {
  const lines = [];
  return { lines, log: (line) => lines.push(line) };
};
const dataFile = (root, name) => join(root, 'src', 'data', 'brix', 'api', `${name}.json`);
const pageFile = (root, name) => join(root, 'src', 'content', 'docs', 'brix', 'components', `${name}.mdx`);
const referenceData = (root) => join(root, 'src', 'data', 'brix', 'reference', 'functions.json');
const referencePage = (root) => join(root, 'src', 'content', 'docs', 'brix', 'reference', 'functions.mdx');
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

test('a family whose example is neither a string nor null is refused, writing nothing', () => {
  const f = fixture();
  try {
    const bad = family('rating', 'Controls');
    bad.vue.example = 3;
    f.put(bad);
    const q = quiet();
    assert.equal(runSync({ from: f.api, root: f.root, log: q.log }), 1);
    assert.match(q.lines.join('\n'), /rating: vue example is not text/);
    assert.equal(existsSync(dataFile(f.root, 'badge')), false);
  } finally {
    f.done();
  }
});

test('a family without the example key is refused', () => {
  const f = fixture();
  try {
    const bad = family('rating', 'Controls');
    delete bad.vue.example;
    f.put(bad);
    const q = quiet();
    assert.equal(runSync({ from: f.api, root: f.root, log: q.log }), 1);
    assert.match(q.lines.join('\n'), /rating: vue example is not text/);
    assert.equal(existsSync(dataFile(f.root, 'badge')), false);
  } finally {
    f.done();
  }
});

test('a family with a null example is accepted', () => {
  const f = fixture();
  try {
    const own = family('rating', 'Controls');
    own.vue.example = null;
    f.put(own);
    assert.equal(runSync({ from: f.api, root: f.root, log: quiet().log }), 0);
    assert.equal(JSON.parse(readFileSync(dataFile(f.root, 'rating'), 'utf8')).vue.example, null);
  } finally {
    f.done();
  }
});

test('a family whose react is null needs no example', () => {
  const f = fixture();
  try {
    const own = family('rating', 'Controls');
    assert.equal(own.react, null);
    f.put(own);
    assert.equal(runSync({ from: f.api, root: f.root, log: quiet().log }), 0);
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

test('copies the functions data byte for byte, beside the family files', () => {
  const f = fixture();
  try {
    assert.equal(runSync({ from: f.api, root: f.root, log: quiet().log }), 0);
    assert.equal(readFileSync(referenceData(f.root), 'utf8'), readFileSync(join(f.api, 'reference', 'functions.json'), 'utf8'));
    assert.equal(existsSync(dataFile(f.root, 'functions')), false, 'the reference is not a family');
  } finally {
    f.done();
  }
});

test('the functions page is created once, and its body survives a second run', () => {
  const f = fixture();
  try {
    runSync({ from: f.api, root: f.root, log: quiet().log });
    const page = readFileSync(referencePage(f.root), 'utf8');
    assert.match(page, /^---\ntitle: Functions\ndescription: The functions the packages export beside their components\.\nsidebar:\n {2}order: 1\n---\n/);
    assert.match(page, /import BrixReference from '..\/..\/..\/..\/components\/brix\/BrixReference.astro';/);
    assert.match(page, /<BrixReference \/>/);
    const own = `${page}\n## Notes\n\nHand-written.\n`;
    writeFileSync(referencePage(f.root), own);
    f.putReference(reference({ summary: 'A changed summary.' }));
    const q = quiet();
    assert.equal(runSync({ from: f.api, root: f.root, log: q.log }), 0);
    assert.match(q.lines.join('\n'), /page frontmatter updated: reference\/functions/);
    assert.equal(readFileSync(referencePage(f.root), 'utf8'), own.replace(/description: .*\n/, 'description: A changed summary.\n'));
  } finally {
    f.done();
  }
});

test('--check fails on a changed functions copy, naming it', () => {
  const f = fixture();
  try {
    runSync({ from: f.api, root: f.root, log: quiet().log });
    assert.equal(runSync({ from: f.api, root: f.root, check: true, log: quiet().log }), 0);
    const data = reference();
    data.vue.groups[0].entries[0].description = 'Changed.';
    f.putReference(data);
    const c = quiet();
    assert.equal(runSync({ from: f.api, root: f.root, check: true, log: c.log }), 1);
    assert.match(c.lines.join('\n'), /changed: reference\/functions\.json/);
  } finally {
    f.done();
  }
});

test('a source without the functions file is refused with the named error, writing nothing', () => {
  const f = fixture();
  try {
    rmSync(join(f.api, 'reference'), { recursive: true });
    const q = quiet();
    assert.equal(runSync({ from: f.api, root: f.root, log: q.log }), 1);
    assert.match(q.lines.join('\n'), /no reference\/functions\.json in .*: run `pnpm api` in the brix checkout/);
    assert.deepEqual(readdirSync(f.root), []);
  } finally {
    f.done();
  }
});

/** The fixture's functions data with its one group changed by `change`. */
const referenceWithGroup = (change) => {
  const data = reference();
  Object.assign(data.vue.groups[0], change);
  return data;
};

test('a functions group naming a family the sync does not copy is refused, writing nothing', () => {
  const f = fixture();
  try {
    f.putReference(referenceWithGroup({ id: 'keycap', family: 'keycap' }));
    const q = quiet();
    assert.equal(runSync({ from: f.api, root: f.root, log: q.log }), 1);
    assert.match(q.lines.join('\n'), /vue group "keycap": no family "keycap"/);
    assert.deepEqual(readdirSync(f.root), []);
  } finally {
    f.done();
  }
});

test('a functions group whose id is not a slug is refused, writing nothing', () => {
  const f = fixture();
  try {
    f.putReference(referenceWithGroup({ id: 'Bad id' }));
    const q = quiet();
    assert.equal(runSync({ from: f.api, root: f.root, log: q.log }), 1);
    assert.match(q.lines.join('\n'), /vue group "Bad id": an id is lowercase letters, digits and hyphens only/);
    assert.deepEqual(readdirSync(f.root), []);
  } finally {
    f.done();
  }
});

test('a functions group without an entries list is refused, writing nothing', () => {
  const f = fixture();
  try {
    const data = reference();
    delete data.vue.groups[0].entries;
    f.putReference(data);
    const q = quiet();
    assert.equal(runSync({ from: f.api, root: f.root, log: q.log }), 1);
    assert.match(q.lines.join('\n'), /vue group "labels": no entries/);
    assert.deepEqual(readdirSync(f.root), []);
  } finally {
    f.done();
  }
});

test('functions data without the core package is refused, writing nothing', () => {
  const f = fixture();
  try {
    const data = reference();
    delete data.core;
    f.putReference(data);
    const q = quiet();
    assert.equal(runSync({ from: f.api, root: f.root, log: q.log }), 1);
    assert.match(q.lines.join('\n'), /reference\/functions\.json: no core groups/);
    assert.deepEqual(readdirSync(f.root), []);
  } finally {
    f.done();
  }
});

test('a core group that names a family is held to the copied families', () => {
  const f = fixture();
  try {
    const data = reference();
    data.core.groups[0].family = 'nowhere';
    f.putReference(data);
    const q = quiet();
    assert.equal(runSync({ from: f.api, root: f.root, log: q.log }), 1);
    assert.match(q.lines.join('\n'), /core group "page-size": no family "nowhere"/);
  } finally {
    f.done();
  }
});

test('a functions group with an empty entries array is accepted', () => {
  const f = fixture();
  try {
    const data = reference();
    data.vue.groups[0].entries = [];
    data.vue.groups[0].types = ['Labels'];
    f.putReference(data);
    assert.equal(runSync({ from: f.api, root: f.root, log: quiet().log }), 0);
    assert.equal(readFileSync(referenceData(f.root), 'utf8'), readFileSync(join(f.api, 'reference', 'functions.json'), 'utf8'));
  } finally {
    f.done();
  }
});

test('functions data of an unknown schema is refused, writing nothing', () => {
  const f = fixture();
  try {
    f.putReference(reference({ schema: 2 }));
    const q = quiet();
    assert.equal(runSync({ from: f.api, root: f.root, log: q.log }), 1);
    assert.match(q.lines.join('\n'), /reference\/functions\.json: schema is 2/);
    assert.deepEqual(readdirSync(f.root), []);
  } finally {
    f.done();
  }
});

test('--check reports a missing functions page', () => {
  const f = fixture();
  try {
    runSync({ from: f.api, root: f.root, log: quiet().log });
    rmSync(referencePage(f.root));
    const c = quiet();
    assert.equal(runSync({ from: f.api, root: f.root, check: true, log: c.log }), 1);
    assert.match(c.lines.join('\n'), /page missing: reference\/functions/);
    assert.equal(existsSync(referencePage(f.root)), false, '--check writes nothing');
  } finally {
    f.done();
  }
});

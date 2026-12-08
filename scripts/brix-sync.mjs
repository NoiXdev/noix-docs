#!/usr/bin/env node
// Copies the brix component API data into this repository and keeps the component pages in step.
//
//   node scripts/brix-sync.mjs [--from <path>] [--check]
//
// `--from` is the brix checkout's `docs/api` directory (default `../noix-brix/docs/api`). The
// script copies every `<family>.json` into `src/data/brix/api/` byte for byte, writes
// `src/data/brix/sidebar.json` (`[{ label: group, items: [family…] }]`), and creates
// `src/content/docs/brix/components/<family>.mdx` for a family that has no page yet. Of an
// existing page it owns the frontmatter's `title`, `description` and `sidebar.order` and nothing
// else: it rewrites those three when they differ from the data, keeps any other frontmatter key,
// and never touches a byte after the frontmatter, so hand-written notes survive a sync. It never
// deletes a page. A family whose data vanished from brix loses its copied data and its sidebar
// entry; its page is reported and left for a person to remove (the build fails on it until then).
//
// ORDER. When `--from` points into a brix checkout (`<checkout>/docs/api` beside
// `<checkout>/apps/playground/src/catalogue.ts`), the groups and the families within a group
// follow the Vue playground's catalogue, and a family the catalogue has no place for fails the
// run. Otherwise the order stored in the existing `sidebar.json` is kept, and a family or group it
// does not hold is appended in alphabetical order.
//
// FUNCTIONS. The source's `reference/functions.json` (the functions, hooks and constants the
// packages export beside their components) is copied byte for byte to
// `src/data/brix/reference/functions.json`, and `src/content/docs/brix/reference/functions.mdx` is
// created when absent. Of that page, too, the script owns the frontmatter's `title`, `description`
// and `sidebar.order` (always 1) and nothing else. A group whose id is not a slug, whose `family`
// is not one of the copied families, or that has no `entries` array is refused (an empty array
// is accepted: the generator keeps a group that has only types), and so is a source without the
// file: it is written by `pnpm api` in the brix checkout. The family loop reads only
// the top-level `*.json`, so it never sees the subdirectory.
//
// `--check` writes nothing and exits 1 when a sync would change anything (data, sidebar, a missing
// page, a page's frontmatter), or when a page has no data behind it, naming them. The docs build
// itself reads only `src/data/brix/`.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const SCHEMA = 1;
const DATA_DIR = 'src/data/brix/api';
const SIDEBAR_FILE = 'src/data/brix/sidebar.json';
const PAGES_DIR = 'src/content/docs/brix/components';
const REFERENCE_SOURCE = 'reference/functions.json';
const REFERENCE_DATA = 'src/data/brix/reference/functions.json';
const REFERENCE_PAGE = 'src/content/docs/brix/reference/functions.mdx';
const REFERENCE_NAME = 'reference/functions';
const SLUG = /^[a-z0-9-]+$/;

const listJson = (dir) =>
  existsSync(dir)
    ? readdirSync(dir)
        .filter((name) => name.endsWith('.json'))
        .map((name) => basename(name, '.json'))
        .sort()
    : [];

const listPages = (dir) =>
  existsSync(dir)
    ? readdirSync(dir)
        .filter((name) => name.endsWith('.mdx'))
        .map((name) => basename(name, '.mdx'))
        .sort()
    : [];

const readText = (file) => (existsSync(file) ? readFileSync(file, 'utf8') : null);

/** Reads and validates every family file of the source. Throws with every problem named. */
function readSource(from) {
  if (!existsSync(from)) throw new Error(`no such directory: ${from}`);
  const names = listJson(from);
  if (names.length === 0) throw new Error(`no family files in ${from}`);
  const problems = [];
  const families = new Map();
  for (const name of names) {
    if (!SLUG.test(name)) {
      problems.push(`${name}.json: a family name is lowercase letters, digits and hyphens only`);
      continue;
    }
    const text = readFileSync(join(from, `${name}.json`), 'utf8');
    let data;
    try {
      data = JSON.parse(text);
    } catch (error) {
      problems.push(`${name}: not valid JSON (${error.message})`);
      continue;
    }
    if (data.schema !== SCHEMA) problems.push(`${name}: schema is ${data.schema}, this script reads schema ${SCHEMA}`);
    if (data.family !== name) problems.push(`${name}: the file names family "${data.family}"`);
    if (typeof data.title !== 'string' || data.title.trim() === '') problems.push(`${name}: empty title`);
    if (typeof data.group !== 'string' || data.group.trim() === '') problems.push(`${name}: empty group`);
    if (typeof data.summary !== 'string' || data.summary.trim() === '') problems.push(`${name}: empty summary`);
    for (const framework of ['vue', 'react']) {
      const pkg = data[framework];
      if (framework === 'react' && pkg == null) continue;
      const example = pkg?.example;
      if (example !== null && typeof example !== 'string') problems.push(`${name}: ${framework} example is not text`);
    }
    families.set(name, { text, data });
  }
  if (problems.length) throw new Error(`refused, nothing written:\n  ${problems.join('\n  ')}`);
  return families;
}

/**
 * Reads and validates the functions data of the source. Throws with every problem named. A group's
 * `id` is an anchor on the page, so it must be a slug; a group's `family`, when set, is a link to a
 * component page, so it must be one of `families`, the families this sync copies.
 */
function readReference(from, families) {
  const file = join(from, REFERENCE_SOURCE);
  if (!existsSync(file)) throw new Error(`no ${REFERENCE_SOURCE} in ${from}: run \`pnpm api\` in the brix checkout`);
  const text = readFileSync(file, 'utf8');
  let data;
  try {
    data = JSON.parse(text);
  } catch (error) {
    throw new Error(`${REFERENCE_SOURCE}: not valid JSON (${error.message})`);
  }
  const problems = [];
  if (data.schema !== SCHEMA) problems.push(`${REFERENCE_SOURCE}: schema is ${data.schema}, this script reads schema ${SCHEMA}`);
  if (typeof data.title !== 'string' || data.title.trim() === '') problems.push(`${REFERENCE_SOURCE}: empty title`);
  if (typeof data.summary !== 'string' || data.summary.trim() === '') problems.push(`${REFERENCE_SOURCE}: empty summary`);
  for (const framework of ['vue', 'react', 'core']) {
    if (!Array.isArray(data[framework]?.groups)) {
      problems.push(`${REFERENCE_SOURCE}: no ${framework} groups`);
      continue;
    }
    for (const group of data[framework].groups) {
      const name = `${REFERENCE_SOURCE}: ${framework} group "${group?.id}"`;
      if (typeof group?.id !== 'string' || !SLUG.test(group.id)) {
        problems.push(`${name}: an id is lowercase letters, digits and hyphens only`);
      }
      if (group?.family != null && !families.has(group.family)) problems.push(`${name}: no family "${group.family}"`);
      if (!Array.isArray(group?.entries)) problems.push(`${name}: no entries`);
    }
  }
  if (problems.length) throw new Error(`refused, nothing written:\n  ${problems.join('\n  ')}`);
  return { text, data };
}

/** The brix checkout `from` sits in, when it is `<checkout>/docs/api` with a playground beside it. */
function checkoutOf(from) {
  const root = resolve(from, '..', '..');
  const catalogue = join(root, 'apps', 'playground', 'src', 'catalogue.ts');
  const routes = join(root, 'apps', 'playground', 'src', 'routes.ts');
  return existsSync(catalogue) && existsSync(routes) ? { catalogue, routes } : null;
}

/**
 * The playground catalogue as `[{ title, paths }]`, component groups only. Each entry's route
 * NAME is turned into its path through `routes.ts`, because a family is matched by the
 * playground path its data names (`filter-check-menu` is served at `/filter-menu`).
 */
function readCatalogue({ catalogue, routes }) {
  const routeText = readFileSync(routes, 'utf8');
  const pathOf = new Map();
  for (const m of routeText.matchAll(/path:\s*'([^']+)'\s*,\s*name:\s*'([^']+)'/g)) pathOf.set(m[2], m[1]);
  const text = readFileSync(catalogue, 'utf8');
  const groups = [];
  const groupPattern = /title:\s*'([^']+)'\s*,(\s*pages:\s*true\s*,)?\s*entries:\s*\[([\s\S]*?)\]\s*,?\s*\}/g;
  for (const m of text.matchAll(groupPattern)) {
    if (m[2]) continue;
    const paths = [...m[3].matchAll(/shipped\(\s*'[^']*'\s*,\s*'([^']+)'\s*\)/g)].map((e) => pathOf.get(e[1]) ?? `/${e[1]}`);
    groups.push({ title: m[1], paths });
  }
  if (groups.length === 0) throw new Error(`could not read any group from ${catalogue}`);
  return groups;
}

const byName = (a, b) => a.localeCompare(b);

/** `[{ label, items }]` in catalogue order, or in the stored order when there is no catalogue. */
function buildSidebar(families, catalogue, stored) {
  const members = new Map();
  for (const [name, { data }] of families) {
    if (!members.has(data.group)) members.set(data.group, []);
    members.get(data.group).push(name);
  }
  let groupOrder;
  let rank;
  if (catalogue) {
    groupOrder = catalogue.map((g) => g.title);
    const position = new Map();
    for (const g of catalogue) g.paths.forEach((path, i) => position.set(`${g.title}\u0000${path}`, i));
    rank = (group, name) => position.get(`${group}\u0000${families.get(name).data.playground?.vue}`);
    const unplaced = [...families.keys()].filter((name) => rank(families.get(name).data.group, name) === undefined);
    if (unplaced.length) {
      throw new Error(
        `the playground catalogue has no place for: ${unplaced
          .map((name) => `${name} (group "${families.get(name).data.group}", path ${families.get(name).data.playground?.vue})`)
          .join(', ')}`,
      );
    }
  } else {
    groupOrder = (stored ?? []).map((g) => g.label);
    const position = new Map();
    for (const g of stored ?? []) g.items.forEach((item, i) => position.set(`${g.label}\u0000${item}`, i));
    rank = (group, name) => position.get(`${group}\u0000${name}`);
  }
  const extraGroups = [...members.keys()].filter((g) => !groupOrder.includes(g)).sort(byName);
  return [...groupOrder, ...extraGroups]
    .filter((group) => members.has(group))
    .map((group) => {
      const items = members.get(group).sort((a, b) => {
        const ra = rank(group, a);
        const rb = rank(group, b);
        if (ra !== undefined && rb !== undefined) return ra - rb;
        if (ra !== undefined) return -1;
        if (rb !== undefined) return 1;
        return byName(a, b);
      });
      return { label: group, items };
    });
}

/** A YAML scalar: plain where that is safe, else a double-quoted (JSON) string. */
const yamlScalar = (value) => (/^[A-Za-z0-9][^:#\n"'`{}[\]&*!|>%@]*$/.test(value) && !/\s$/.test(value) ? value : JSON.stringify(value));

/** The generated page of a family. The description is the summary as plain text. */
export function pageFor(data, order) {
  const description = data.summary.replace(/`/g, '').trim();
  return [
    '---',
    `title: ${yamlScalar(data.title)}`,
    `description: ${yamlScalar(description)}`,
    'sidebar:',
    `  order: ${order}`,
    '---',
    '',
    "import BrixApi from '../../../../components/brix/BrixApi.astro';",
    '',
    `<BrixApi family="${data.family}" />`,
    '',
  ].join('\n');
}

/** The generated functions page. The description is the summary as plain text. */
export function referencePageFor(data) {
  const description = data.summary.replace(/`/g, '').trim();
  return [
    '---',
    `title: ${yamlScalar(data.title)}`,
    `description: ${yamlScalar(description)}`,
    'sidebar:',
    '  order: 1',
    '---',
    '',
    "import BrixReference from '../../../../components/brix/BrixReference.astro';",
    '',
    '<BrixReference />',
    '',
  ].join('\n');
}

/** Splits a page into its frontmatter lines and the rest, byte for byte. */
function splitPage(text) {
  const match = /^---\r?\n([\s\S]*?)\r?\n---(\r?\n|$)/.exec(text);
  if (!match) return null;
  return { lines: match[1].split(/\r?\n/), rest: text.slice(match[0].length) };
}

/**
 * The page with its `title`, `description` and `sidebar.order` set from the data. Every other
 * frontmatter key, and everything after the frontmatter, is kept as it is. A key's block is its
 * line plus the indented lines below it.
 */
export function withFrontmatter(text, data, order) {
  return restamp(text, pageFor(data, order), order);
}

/** `text` with the `title`, `description` and `sidebar.order` of the generated page `generated`. */
function restamp(text, generated, order) {
  const fresh = splitPage(generated).lines;
  const page = splitPage(text);
  if (!page) return `${generated.split('\n---\n')[0]}\n---\n${text}`;
  const blocks = [];
  for (const line of page.lines) {
    if (/^\S/.test(line) || blocks.length === 0) blocks.push([line]);
    else blocks[blocks.length - 1].push(line);
  }
  const keyOf = (block) => /^([A-Za-z_][\w-]*):/.exec(block[0])?.[1];
  const set = (key, lines) => {
    const i = blocks.findIndex((b) => keyOf(b) === key);
    if (i === -1) blocks.push(lines);
    else blocks[i] = lines;
  };
  set('title', [fresh[0]]);
  set('description', [fresh[1]]);
  const sidebar = blocks.find((b) => keyOf(b) === 'sidebar');
  const orderLine = `  order: ${order}`;
  if (!sidebar) blocks.push(['sidebar:', orderLine]);
  else {
    const i = sidebar.findIndex((line, n) => n > 0 && /^\s+order:/.test(line));
    if (i === -1) sidebar.push(orderLine);
    else sidebar[i] = `${/^(\s+)/.exec(sidebar[i])[1]}order: ${order}`;
  }
  return `---\n${blocks.flat().join('\n')}\n---\n${page.rest}`;
}

/**
 * Plans a sync and, unless `check`, carries it out. Returns the exit code; every line of output
 * goes through `log`.
 */
export function runSync({ from, root, check = false, log = console.log }) {
  let families;
  let reference;
  let catalogue = null;
  try {
    families = readSource(from);
    reference = readReference(from, families);
    const checkout = checkoutOf(from);
    if (checkout) catalogue = readCatalogue(checkout);
  } catch (error) {
    log(`brix-sync: ${error.message}`);
    return 1;
  }

  const dataDir = join(root, DATA_DIR);
  const pagesDir = join(root, PAGES_DIR);
  const sidebarFile = join(root, SIDEBAR_FILE);
  const storedText = readText(sidebarFile);
  let stored = null;
  if (storedText) {
    try {
      stored = JSON.parse(storedText);
    } catch {
      stored = null;
    }
  }
  let sidebar;
  try {
    sidebar = buildSidebar(families, catalogue, stored);
  } catch (error) {
    log(`brix-sync: ${error.message}`);
    return 1;
  }
  const sidebarText = `${JSON.stringify(sidebar, null, 2)}\n`;
  const order = new Map(sidebar.flatMap((g) => g.items).map((name, i) => [name, i + 1]));

  const copied = listJson(dataDir);
  const pages = listPages(pagesDir);
  const appeared = [...families.keys()].filter((name) => !copied.includes(name));
  const vanished = copied.filter((name) => !families.has(name));
  const changed = [...families.keys()].filter(
    (name) => copied.includes(name) && readText(join(dataDir, `${name}.json`)) !== families.get(name).text,
  );
  const newPages = [...families.keys()].filter((name) => !pages.includes(name));
  const restamped = new Map();
  for (const name of [...families.keys()].filter((n) => pages.includes(n))) {
    const text = readFileSync(join(pagesDir, `${name}.mdx`), 'utf8');
    const next = withFrontmatter(text, families.get(name).data, order.get(name));
    if (next !== text) restamped.set(name, next);
  }
  const orphanPages = pages.filter((name) => !families.has(name));
  const sidebarChanged = storedText !== sidebarText;

  const referenceData = join(root, REFERENCE_DATA);
  const referencePage = join(root, REFERENCE_PAGE);
  const referenceDataText = readText(referenceData);
  const referenceChanged = referenceDataText !== reference.text;
  const referencePageText = readText(referencePage);
  const referenceRestamped =
    referencePageText === null ? null : restamp(referencePageText, referencePageFor(reference.data), 1);
  const referencePageChanged = referenceRestamped !== null && referenceRestamped !== referencePageText;

  const report = [];
  if (appeared.length) report.push(`appeared: ${appeared.join(', ')}`);
  if (changed.length) report.push(`changed: ${changed.join(', ')}`);
  if (referenceChanged) report.push(`${referenceDataText === null ? 'appeared' : 'changed'}: ${REFERENCE_SOURCE}`);
  if (vanished.length) report.push(`vanished: ${vanished.join(', ')}`);
  if (newPages.length) report.push(`${check ? 'page missing' : 'page created'}: ${newPages.join(', ')}`);
  if (restamped.size) report.push(`${check ? 'page frontmatter differs' : 'page frontmatter updated'}: ${[...restamped.keys()].join(', ')}`);
  if (referencePageText === null) report.push(`${check ? 'page missing' : 'page created'}: ${REFERENCE_NAME}`);
  if (referencePageChanged) {
    report.push(`${check ? 'page frontmatter differs' : 'page frontmatter updated'}: ${REFERENCE_NAME}`);
  }
  if (sidebarChanged) report.push(`${check ? 'differs' : 'written'}: ${SIDEBAR_FILE}`);

  if (check) {
    for (const name of orphanPages) report.push(`page without data: ${PAGES_DIR}/${name}.mdx`);
    if (report.length === 0) {
      log(`brix-sync --check: ${families.size} families in step with ${from}`);
      return 0;
    }
    log(`brix-sync --check: out of step with ${from}`);
    for (const line of report) log(`  ${line}`);
    log('  run `npm run brix:sync` to bring the copy in step');
    return 1;
  }

  mkdirSync(dataDir, { recursive: true });
  mkdirSync(pagesDir, { recursive: true });
  for (const name of [...appeared, ...changed]) writeFileSync(join(dataDir, `${name}.json`), families.get(name).text);
  for (const name of vanished) rmSync(join(dataDir, `${name}.json`));
  if (sidebarChanged) writeFileSync(sidebarFile, sidebarText);
  for (const [name, text] of restamped) writeFileSync(join(pagesDir, `${name}.mdx`), text);
  for (const name of newPages) writeFileSync(join(pagesDir, `${name}.mdx`), pageFor(families.get(name).data, order.get(name)));
  if (referenceChanged) {
    mkdirSync(dirname(referenceData), { recursive: true });
    writeFileSync(referenceData, reference.text);
  }
  if (referencePageText === null) {
    mkdirSync(dirname(referencePage), { recursive: true });
    writeFileSync(referencePage, referencePageFor(reference.data));
  } else if (referencePageChanged) writeFileSync(referencePage, referenceRestamped);

  log(`brix-sync: ${families.size} families from ${from}`);
  for (const line of report) log(`  ${line}`);
  for (const name of orphanPages) {
    log(`  page without data, left in place: ${PAGES_DIR}/${name}.mdx — remove it by hand (and add a redirect)`);
  }
  if (report.length === 0 && orphanPages.length === 0) log('  nothing changed');
  return 0;
}

function parseArgs(argv) {
  const here = dirname(fileURLToPath(import.meta.url));
  const options = { root: resolve(here, '..'), from: null, check: false };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--check') options.check = true;
    else if (arg === '--from' || arg === '--root') {
      const value = argv[++i];
      if (value === undefined || value.startsWith('--')) throw new Error(`${arg} needs a path`);
      options[arg.slice(2)] = value;
    }
    else throw new Error(`unknown argument: ${arg}`);
  }
  options.from = options.from ? resolve(options.from) : resolve(options.root, '../noix-brix/docs/api');
  return options;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  let options;
  try {
    options = parseArgs(process.argv.slice(2));
  } catch (error) {
    console.error(`brix-sync: ${error.message}`);
    process.exit(2);
  }
  process.exit(runSync(options));
}

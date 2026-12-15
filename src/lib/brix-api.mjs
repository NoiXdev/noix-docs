// Helpers over the brix component API data (`src/data/brix/api/<family>.json`, schema 1), shared by
// the page renderer (`src/components/brix/BrixApi.astro`) and the plain-text output for language
// models (`src/lib/llms.ts`). Plain JavaScript so the node:test suite in `scripts/` can load it.

/** Lowercase letters and digits only, so `DataTable`, `data-table` and `Data table` compare equal. */
const squash = (text) => text.toLowerCase().replace(/[^a-z0-9]/g, '');

/**
 * The components of one package in reading order: the one the family is named after first (its
 * name matches the family's slug or title), the rest in the data's order.
 *
 * @template {{ name: string }} C
 * @param {{ family: string, title: string }} data
 * @param {C[]} components
 * @returns {C[]}
 */
export function orderComponents(data, components) {
  const names = [squash(data.family), squash(data.title)];
  const main = components.findIndex((c) => names.includes(squash(c.name)));
  if (main <= 0) return components;
  return [components[main], ...components.slice(0, main), ...components.slice(main + 1)];
}

/** `null` and the recorded `"undefined"` both mean: no default worth printing. */
export const hasDefault = (value) => value !== null && value !== undefined && value !== 'undefined';

/**
 * Components that share an import path, in the given order, with their peers merged.
 *
 * @param {{ name: string, importPath: string, peers: string[] }[]} components
 * @returns {{ path: string, names: string[], peers: string[] }[]}
 */
export function importGroups(components) {
  /** @type {{ path: string, names: string[], peers: string[] }[]} */
  const groups = [];
  for (const c of components) {
    let group = groups.find((g) => g.path === c.importPath);
    if (!group) {
      group = { path: c.importPath, names: [], peers: [] };
      groups.push(group);
    }
    group.names.push(c.name);
    for (const peer of c.peers) if (!group.peers.includes(peer)) group.peers.push(peer);
  }
  return groups;
}

/** One import statement; more than three names break onto lines. */
export const importLine = (names, path) =>
  names.length > 3
    ? `import {\n${names.map((n) => `  ${n},`).join('\n')}\n} from '${path}';`
    : `import { ${names.join(', ')} } from '${path}';`;

/** The sentence a React tab shows for a family the React package does not hold. */
export const NOT_IN_REACT = 'Not available in the React package yet.';

// ---------------------------------------------------------------------------------------------
// Markdown, for llms.txt. Only what the page shows, as text.

/** A code span that survives backticks inside it. */
const code = (text) => (text.includes('`') ? `\`\` ${text} \`\`` : `\`${text}\``);
/** A table cell: one line, pipes escaped. */
const cell = (text) => text.replace(/\s*\n\s*/g, ' ').replace(/\|/g, '\\|').trim();
const prose = (text) => text.replace(/\n\s*\n/g, '\n\n').trim();

function table(header, rows) {
  return [
    `| ${header.join(' | ')} |`,
    `| ${header.map(() => '---').join(' | ')} |`,
    ...rows.map((row) => `| ${row.map(cell).join(' | ')} |`),
  ].join('\n');
}

const marks = (p) => [p.required ? 'required' : '', p.kind && p.kind !== 'prop' ? p.kind : ''].filter(Boolean);
const nameWithMarks = (p) => {
  const m = marks(p);
  return m.length ? `${code(p.name)} (${m.join(', ')})` : code(p.name);
};

function bySource(items) {
  const groups = new Map();
  for (const item of items) {
    if (item.source === 'brix') continue;
    groups.set(item.source, [...(groups.get(item.source) ?? []), item]);
  }
  return [...groups.entries()];
}

function componentMarkdown(c, framework) {
  const out = [`### ${c.name}`, ''];
  if (c.description) out.push(prose(c.description), '');
  if (c.domTarget) out.push(`Other attributes go to the ${code(c.domTarget)} element.`, '');

  const props = c.props.filter((p) => p.source === 'brix');
  out.push('Props:', '');
  if (props.length === 0) out.push('No props of its own.', '');
  else
    out.push(
      table(
        ['Name', 'Type', 'Default', 'Description'],
        props.map((p) => [nameWithMarks(p), code(p.type), hasDefault(p.default) ? code(p.default) : '–', p.description]),
      ),
      '',
    );
  for (const [source, list] of bySource(c.props)) {
    const items = list.map(
      (p) => `- ${nameWithMarks(p)}: ${code(p.type)}${hasDefault(p.default) ? `, default ${code(p.default)}` : ''}`,
    );
    out.push(`Also accepts these props, passed through to the underlying part (${code(source)}):`, '', ...items, '');
  }
  if (c.models.length) out.push(`Two-way binding: ${c.models.map(code).join(', ')}.`, '');

  const events = c.events.filter((e) => e.source === 'brix');
  if (events.length) {
    out.push('Events:', '');
    out.push(
      table(['Name', 'Payload', 'Description'], events.map((e) => [code(e.name), e.payload ? code(e.payload) : '–', e.description])),
      '',
    );
  }
  for (const [source, list] of bySource(c.events)) {
    const items = list.map((e) => `- ${code(e.name)}${e.payload ? `: ${code(e.payload)}` : ''}`);
    out.push(`Also emits these events, passed through from the underlying part (${code(source)}):`, '', ...items, '');
  }
  if (c.slots.length) {
    out.push('Slots:', '');
    out.push(
      table(['Name', 'Slot props', 'Description'], c.slots.map((s) => [code(s.name), s.props ? code(s.props) : '–', s.description])),
      '',
    );
  }
  if (c.exposed.length) {
    out.push(framework === 'vue' ? 'Exposed:' : 'Ref handle:', '');
    out.push(table(['Name', 'Type', 'Description'], c.exposed.map((x) => [code(x.name), code(x.type), x.description])), '');
  }
  return out;
}

/** The language of a package's usage example. */
export const exampleLang = (key) => (key === 'react' ? 'tsx' : 'vue');

/** A fence longer than any backtick run in `text` (at least three). */
const fenceFor = (text) => '`'.repeat(Math.max(3, ...[...text.matchAll(/`+/g)].map((m) => m[0].length + 1)));

/** A package's usage example as `Example:` and a fenced block, without the text's final newline. */
function exampleMarkdown(example, framework) {
  const body = example.replace(/\n$/, '');
  const fence = fenceFor(body);
  return ['Example:', '', `${fence}${exampleLang(framework)}`, body, fence, ''];
}

/**
 * A family's API as Markdown: per framework the import lines, the optional peers, the exported
 * types, and per component its description and tables. Headings start at level 2.
 */
export function familyMarkdown(data) {
  const out = [];
  // Examples go through the blank-line collapse as markers and are put back afterwards, verbatim.
  const examples = [];
  if (data.playground?.vue) out.push(`Vue playground: https://brix.noix.dev/vue/${data.playground.vue.replace(/^\/+/, '')}`);
  if (data.react && data.playground?.react) {
    out.push(`React playground: https://brix.noix.dev/react/${data.playground.react.replace(/^\/+/, '')}`);
  }
  if (out.length) out.push('');
  for (const [framework, label] of [
    ['vue', 'Vue'],
    ['react', 'React'],
  ]) {
    const pkg = data[framework];
    out.push(`## ${label}`, '');
    if (!pkg) {
      out.push(NOT_IN_REACT, '');
      continue;
    }
    const components = orderComponents(data, pkg.components);
    for (const group of importGroups(components)) {
      out.push(`\`\`\`${referenceLang(framework)}`, importLine(group.names, group.path), '```', '');
      if (group.peers.length) {
        out.push(`This import needs optional peer dependencies that you install yourself: ${group.peers.map(code).join(', ')}.`, '');
      }
    }
    if (pkg.example) {
      examples.push(exampleMarkdown(pkg.example, framework).join('\n'));
      out.push(`\u0000example${examples.length - 1}\u0000`, '');
    }
    if (pkg.types.length) out.push(`Exported types: ${pkg.types.map(code).join(', ')}.`, '');
    for (const c of components) out.push(...componentMarkdown(c, framework));
  }
  const text = out.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  return `${text.replace(/\u0000example(\d+)\u0000/g, (_, n) => examples[Number(n)].trimEnd())}\n`;
}

// ---------------------------------------------------------------------------------------------
// The functions reference (`src/data/brix/reference/functions.json`, schema 1): the functions,
// hooks and constants the packages export beside their components.

/** The docs page of a component family. */
export const familyPage = (family) => `/brix/components/${family}/`;

/**
 * The packages the functions page draws, in tab order: the key in the data and the tab's label.
 * The anchors `#<key>` and `#<key>-<group id>` follow from the key.
 */
export const REFERENCE_PACKAGES = [
  ['vue', 'Vue'],
  ['react', 'React'],
  ['core', 'Core'],
];

/** The language of a package's import line. */
export const referenceLang = (key) => (key === 'react' ? 'tsx' : 'ts');

/** The anchor of a group on the functions page, in one package's tab. */
export const referenceAnchor = (framework, id) => `${framework}-${id}`;

/** The functions page. */
export const REFERENCE_PAGE = '/brix/reference/functions/';

/**
 * The functions reference as Markdown: per package, per group its import line, the family page
 * when the group belongs to one, a table of the entries (a constant's value beside its type) and
 * the exported types. Headings start at level 2.
 */
export function referenceMarkdown(data) {
  const out = [];
  for (const [framework, label] of REFERENCE_PACKAGES) {
    const pkg = data[framework];
    out.push(`## ${label}`, '');
    if (!pkg || pkg.groups.length === 0) {
      out.push(`The ${label} package exports no functions.`, '');
      continue;
    }
    for (const group of pkg.groups) {
      out.push(`### ${group.title}`, '');
      if (group.family) out.push(`Component page: https://docs.noix.dev${familyPage(group.family)}`, '');
      // A group may hold only types: then there is no import line and no table to draw.
      if (group.entries.length > 0) {
        const names = group.entries.map((e) => e.name);
        out.push(`\`\`\`${referenceLang(framework)}`, importLine(names, group.importPath), '```', '');
        out.push(
          table(
            ['Name', 'Kind', 'Signature', 'Description'],
            group.entries.map((e) => [
              code(e.name),
              e.kind,
              [e.signature ? code(e.signature) : '', e.value ? `value ${code(e.value)}` : ''].filter(Boolean).join(', '),
              e.description,
            ]),
          ),
          '',
        );
      }
      if (group.types.length) out.push(`Exported types: ${group.types.map(code).join(', ')}.`, '');
    }
  }
  return `${out.join('\n').replace(/\n{3,}/g, '\n\n').trim()}\n`;
}

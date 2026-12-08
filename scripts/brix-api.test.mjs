import { test } from 'node:test';
import assert from 'node:assert/strict';
import { familyMarkdown, orderComponents, referenceMarkdown } from '../src/lib/brix-api.mjs';

const prop = (name, extra = {}) => ({
  name,
  type: 'string',
  required: false,
  default: null,
  description: '',
  kind: 'prop',
  source: 'brix',
  ...extra,
});
const component = (name, extra = {}) => ({
  name,
  importPath: '@noix-dev/brix-vue',
  peers: [],
  description: '',
  domTarget: null,
  props: [],
  models: [],
  events: [],
  slots: [],
  exposed: [],
  ...extra,
});

const FAMILY = {
  schema: 1,
  family: 'data-table',
  title: 'Data table',
  group: 'Data',
  summary: 'A table.',
  playground: { vue: '/data-table', react: null },
  vue: {
    package: '@noix-dev/brix-vue',
    importPath: '@noix-dev/brix-vue',
    peers: [],
    types: ['DataTableColumn'],
    components: [
      component('ColumnMenu'),
      component('DataTable', {
        description: 'Sorts rows by `key`.\n\nSecond paragraph.',
        props: [
          prop('size', { type: "'a' | 'b'", default: "'a'", required: true, description: 'Pick\none.' }),
          prop('rows', { default: 'undefined' }),
          prop('open', { type: 'boolean', source: 'reka-ui', default: 'false' }),
        ],
        models: ['v-model:sort'],
        events: [
          { name: 'update:sort', payload: 'value: Sort', description: 'New sort.', source: 'brix' },
          { name: 'escapeKeyDown', payload: '', description: '', source: 'reka-ui' },
        ],
        slots: [{ name: 'empty', props: '', description: 'Shown with no rows.' }],
        exposed: [{ name: 'focus', type: '() => void', description: 'Focuses it.' }],
      }),
    ],
  },
  react: null,
};

test('the component the family is named after comes first', () => {
  const names = orderComponents(FAMILY, FAMILY.vue.components).map((c) => c.name);
  assert.deepEqual(names, ['DataTable', 'ColumnMenu']);
  const none = [component('A'), component('B')];
  assert.deepEqual(orderComponents(FAMILY, none), none);
});

test('a family renders as Markdown with escaped tables and the React sentence', () => {
  const md = familyMarkdown(FAMILY);
  assert.match(md, /^Vue playground: https:\/\/brix\.noix\.dev\/vue\/data-table\n/);
  assert.doesNotMatch(md, /React playground/);
  assert.match(md, /```ts\nimport \{ DataTable, ColumnMenu \} from '@noix-dev\/brix-vue';\n```/);
  assert.match(md, /Exported types: `DataTableColumn`\./);
  assert.ok(md.indexOf('### DataTable') < md.indexOf('### ColumnMenu'));
  assert.match(md, /Sorts rows by `key`\.\n\nSecond paragraph\./);
  assert.match(md, /\| `size` \(required\) \| `'a' \\\| 'b'` \| `'a'` \| Pick one\. \|/);
  assert.match(md, /\| `rows` \| `string` \| – \| {2}\|/);
  assert.match(md, /passed through to the underlying part \(`reka-ui`\):\n\n- `open`: `boolean`, default `false`/);
  assert.match(md, /Two-way binding: `v-model:sort`\./);
  assert.match(md, /\| `update:sort` \| `value: Sort` \| New sort\. \|/);
  assert.match(md, /passed through from the underlying part \(`reka-ui`\):\n\n- `escapeKeyDown`\n/);
  assert.match(md, /\| `empty` \| – \| Shown with no rows\. \|/);
  assert.match(md, /Exposed:\n\n\| Name \| Type \| Description \|/);
  assert.match(md, /## React\n\nNot available in the React package yet\.\n$/);
  assert.match(md, /### ColumnMenu\n\nProps:\n\nNo props of its own\./);
  assert.doesNotMatch(md, /null|undefined/);
});

const REFERENCE = {
  schema: 1,
  title: 'Functions',
  summary: 'The functions.',
  vue: {
    package: '@noix-dev/brix-vue',
    groups: [
      {
        id: 'update-check',
        title: 'Update check',
        family: null,
        importPath: '@noix-dev/brix-vue',
        entries: [
          { name: 'createUpdateCheck', kind: 'function', signature: '(o: A | B) => C', value: null, description: 'Watches for a `newer` build.' },
          { name: 'UPDATE_POLL_MS', kind: 'constant', signature: 'number', value: '300_000', description: 'How often.' },
          { name: 'toneClasses', kind: 'constant', signature: null, value: null, description: 'The tones.' },
        ],
        types: ['UpdateCheck', 'UpdateCheckOptions'],
      },
      {
        id: 'badge',
        title: 'Badge',
        family: 'badge',
        importPath: '@noix-dev/brix-vue',
        entries: [{ name: 'badgeVariants', kind: 'function', signature: null, value: null, description: 'The recipe.' }],
        types: [],
      },
    ],
  },
  react: { package: '@noix-dev/brix-react', groups: [] },
  core: {
    package: '@noix-dev/brix-core',
    groups: [
      {
        id: 'page-size',
        title: 'Page size',
        family: null,
        importPath: '@noix-dev/brix-core',
        entries: [{ name: 'PAGE_SIZES', kind: 'constant', signature: 'readonly number[]', value: null, description: 'The sizes.' }],
        types: ['PageSize'],
      },
    ],
  },
};

test('an example is a fenced block under the import line', () => {
  const example = '<template>\n    <A :b="`x|y`" />{{ c }}\n</template>\n';
  const md = familyMarkdown({ ...FAMILY, vue: { ...FAMILY.vue, example } });
  const open = md.indexOf('Example:\n\n```vue\n');
  assert.ok(open > md.indexOf("from '@noix-dev/brix-vue';"));
  assert.ok(open < md.indexOf('###'));
  assert.ok(md.includes(`Example:\n\n\`\`\`vue\n${example.replace(/\n$/, '')}\n\`\`\`\n`));
});

test('a fence is longer than any backtick run inside the example', () => {
  const md = familyMarkdown({ ...FAMILY, vue: { ...FAMILY.vue, example: 'a ```` b\n' } });
  assert.match(md, /Example:\n\n`{5}vue\na ```` b\n`{5}\n/);
});

test('an example reaches the Markdown verbatim, blank lines included', () => {
  const md = familyMarkdown({ ...FAMILY, vue: { ...FAMILY.vue, example: 'a\n\n\nb\n' } });
  assert.ok(md.includes('```vue\na\n\n\nb\n```\n'));
});

test('a React example is fenced as tsx', () => {
  const react = { ...FAMILY.vue, package: '@noix-dev/brix-react', importPath: '@noix-dev/brix-react', example: 'const a = <A />;\n' };
  const md = familyMarkdown({ ...FAMILY, react });
  assert.ok(md.includes('Example:\n\n```tsx\nconst a = <A />;\n```\n'));
});

test('a run of exactly three backticks gets a fence of four', () => {
  const md = familyMarkdown({ ...FAMILY, vue: { ...FAMILY.vue, example: 'a ``` b\n' } });
  assert.match(md, /Example:\n\n`{4}vue\na ``` b\n`{4}\n/);
});

test('an example that ends in backticks keeps them inside the fence', () => {
  const md = familyMarkdown({ ...FAMILY, vue: { ...FAMILY.vue, example: 'x ```\n' } });
  assert.match(md, /`{4}vue\nx ```\n`{4}\n/);
  const bare = familyMarkdown({ ...FAMILY, vue: { ...FAMILY.vue, example: 'x ```' } });
  assert.match(bare, /`{4}vue\nx ```\n`{4}\n/);
});

test('a null example draws nothing', () => {
  assert.doesNotMatch(familyMarkdown({ ...FAMILY, vue: { ...FAMILY.vue, example: null } }), /Example:/);
  assert.doesNotMatch(familyMarkdown(FAMILY), /Example:/);
});

test('the functions reference renders as Markdown, one row per entry', () => {
  const md = referenceMarkdown(REFERENCE);
  assert.match(md, /^## Vue\n\n### Update check\n\n```ts\nimport \{ createUpdateCheck, UPDATE_POLL_MS, toneClasses \} from '@noix-dev\/brix-vue';\n```\n/);
  assert.match(md, /\| Name \| Kind \| Signature \| Description \|\n\| --- \| --- \| --- \| --- \|\n/);
  assert.match(md, /\| `createUpdateCheck` \| function \| `\(o: A \\\| B\) => C` \| Watches for a `newer` build\. \|/);
  assert.match(md, /\| `UPDATE_POLL_MS` \| constant \| `number`, value `300_000` \| How often\. \|/);
  assert.match(md, /\| `toneClasses` \| constant \| {2}\| The tones\. \|/);
  assert.match(md, /\| `badgeVariants` \| function \| {2}\| The recipe\. \|/);
  assert.match(md, /Exported types: `UpdateCheck`, `UpdateCheckOptions`\./);
  assert.match(md, /### Badge\n\nComponent page: https:\/\/docs\.noix\.dev\/brix\/components\/badge\/\n/);
  assert.ok(md.indexOf('### Update check') < md.indexOf('### Badge'));
  assert.match(md, /## React\n\nThe React package exports no functions\.\n\n## Core\n/);
  assert.match(md, /## Core\n\n### Page size\n\n```ts\nimport \{ PAGE_SIZES \} from '@noix-dev\/brix-core';\n```\n/);
  assert.match(md, /Exported types: `PageSize`\.\n$/);
  assert.doesNotMatch(md, /null|undefined/);
});

test('a functions group with no entries draws no import line and no table, and keeps its types', () => {
  const md = referenceMarkdown({
    vue: {
      package: 'v',
      groups: [{ id: 'shapes', title: 'Shapes', family: 'badge', importPath: 'v', entries: [], types: ['Shape'] }],
    },
    react: { package: 'r', groups: [] },
    core: { package: 'c', groups: [] },
  });
  assert.doesNotMatch(md, /import \{/);
  assert.doesNotMatch(md, /\| Name \|/);
  assert.doesNotMatch(md, /```/);
  assert.match(md, /### Shapes\n\nComponent page: https:\/\/docs\.noix\.dev\/brix\/components\/badge\/\n\nExported types: `Shape`\.\n/);
});

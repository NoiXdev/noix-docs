import { test } from 'node:test';
import assert from 'node:assert/strict';
import { familyMarkdown, orderComponents } from '../src/lib/brix-api.mjs';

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

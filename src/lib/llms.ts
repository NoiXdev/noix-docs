/**
 * Plain-text versions of the docs for language models and answer engines
 * (https://llmstxt.org): /llms.txt is an index with one line per page,
 * /llms-full.txt and /llms/<product>.txt hold the full Markdown. A brix
 * component page's `<BrixApi family="…" />` is replaced there by the same API
 * the page draws, as Markdown, from `src/data/brix/api/`, and the functions
 * page's `<BrixReference />` by the functions it draws, from
 * `src/data/brix/reference/functions.json`.
 */
import { getCollection, type CollectionEntry } from 'astro:content';
import { products, categoryOf, SITE, DOCS_TITLE, type Product } from '../data/products';
import { familyMarkdown, referenceMarkdown } from './brix-api.mjs';
import brixReference from '../data/brix/reference/functions.json';

const brixApi = import.meta.glob<Record<string, unknown>>('../data/brix/api/*.json', { eager: true, import: 'default' });
const BRIX_API_TAG = /^\s*<BrixApi\s+family="([a-z0-9-]+)"\s*\/>\s*$/m;
const BRIX_REFERENCE_TAG = /^\s*<BrixReference\s*\/>\s*$/m;

const ORIGIN = 'https://docs.noix.dev';
type Doc = CollectionEntry<'docs'>;

const url = (doc: Doc) => `${ORIGIN}/${doc.id}/`;

/** Sidebar order first, then path, so the text reads in the same order as the sidebar. */
const sorted = (docs: Doc[]) =>
  [...docs].sort((a, b) => {
    const sa = a.id.split('/').slice(0, -1).join('/');
    const sb = b.id.split('/').slice(0, -1).join('/');
    if (sa !== sb) return sa.localeCompare(sb);
    const oa = a.data.sidebar?.order ?? 999;
    const ob = b.data.sidebar?.order ?? 999;
    return oa - ob || a.id.localeCompare(b.id);
  });

const docsOf = async (p: Product) => sorted((await getCollection('docs')).filter((d) => d.id.startsWith(`${p.slug}/`)));

/** MDX bodies: drop imports, exports and component tags, keep the Markdown. */
const plain = (body = '') =>
  body
    .replace(/^(import|export)\s.*$/gm, '')
    .replace(/^\s*<\/?[A-Z][\w.]*[^>]*>\s*$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

/** The body as Markdown, with a brix API or functions tag expanded in place. */
const bodyText = (body = ''): string[] => {
  let match = BRIX_API_TAG.exec(body);
  let expanded: string;
  if (match) {
    const data = brixApi[`../data/brix/api/${match[1]}.json`];
    if (!data) throw new Error(`llms: no brix API data for the family "${match[1]}"`);
    expanded = familyMarkdown(data);
  } else {
    match = BRIX_REFERENCE_TAG.exec(body);
    if (!match) return [plain(body)];
    expanded = referenceMarkdown(brixReference);
  }
  const before = plain(body.slice(0, match.index));
  const after = plain(body.slice(match.index + match[0].length));
  return [before, expanded.trim(), after].filter(Boolean).flatMap((part) => [part, '']).slice(0, -1);
};

const productHeader = (p: Product) =>
  [
    `${p.name}: ${p.tagline}`,
    `Area: ${categoryOf(p).title}. Runs on: ${p.runsOn}.`,
    p.site ? `Project page: ${p.site}` : '',
    p.repo ? `Source code: ${p.repo}` : '',
    p.lang === 'de' ? 'This guide is written in German.' : '',
  ]
    .filter(Boolean)
    .join('\n');

export async function llmsIndex(): Promise<string> {
  const out = [
    `# ${DOCS_TITLE}`,
    '',
    '> Guides for the open-source tools from NoiXdev: how to install, set up and use them. NoiXdev is two developers from Germany. The tools run on your own computer or server, need no account and send no data to us.',
    '',
    `Overview of all projects, with comparisons and FAQs: ${SITE}/llms.txt`,
    '',
  ];
  for (const p of products) {
    out.push(`## ${p.name}`, '', productHeader(p), '');
    for (const d of await docsOf(p)) {
      out.push(`- [${d.data.title}](${url(d)})${d.data.description ? `: ${d.data.description}` : ''}`);
    }
    out.push('');
  }
  out.push('## Full text', '', `- [All guides in one file](${ORIGIN}/llms-full.txt)`);
  for (const p of products) out.push(`- [${p.name}](${ORIGIN}/llms/${p.slug}.txt)`);
  return `${out.join('\n')}\n`;
}

export async function llmsProduct(p: Product): Promise<string> {
  const out = [`# ${p.name} documentation`, '', productHeader(p), ''];
  for (const d of await docsOf(p)) {
    out.push('---', '', `# ${d.data.title}`, '', `Source: ${url(d)}`, '');
    if (d.data.description) out.push(`> ${d.data.description}`, '');
    out.push(...bodyText(d.body), '');
  }
  return `${out.join('\n')}\n`;
}

export async function llmsFull(): Promise<string> {
  const parts = [`# ${DOCS_TITLE}: full text`, '', 'Every guide on docs.noix.dev as plain Markdown, product by product.', ''];
  for (const p of products) parts.push(await llmsProduct(p));
  return parts.join('\n');
}

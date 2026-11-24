/**
 * Plain-text versions of the docs for language models and answer engines
 * (https://llmstxt.org): /llms.txt is an index with one line per page,
 * /llms-full.txt and /llms/<product>.txt hold the full Markdown.
 */
import { getCollection, type CollectionEntry } from 'astro:content';
import { products, categoryOf, SITE, DOCS_TITLE, type Product } from '../data/products';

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
    out.push(plain(d.body), '');
  }
  return `${out.join('\n')}\n`;
}

export async function llmsFull(): Promise<string> {
  const parts = [`# ${DOCS_TITLE}: full text`, '', 'Every guide on docs.noix.dev as plain Markdown, product by product.', ''];
  for (const p of products) parts.push(await llmsProduct(p));
  return parts.join('\n');
}

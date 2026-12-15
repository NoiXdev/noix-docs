import { defineRouteMiddleware } from '@astrojs/starlight/route-data';
import { products, productBySlug, sectionLabel, SITE, DOCS_TITLE } from './data/products';
import brixReference from './data/brix/reference/functions.json';
import { REFERENCE_PACKAGES, referenceAnchor } from './lib/brix-api.mjs';

/**
 * Runs for every docs page before it renders:
 *
 * 1. Puts the product name into the <title>, so pages with the same name
 *    across products differ ("Requirements | Inventorix | NoiXdev Docs").
 * 2. Sets the page language for guides that are not in English (`lang` in products.ts).
 * 3. Adds a social preview image (rendered by src/pages/og/[...slug].png.ts).
 * 4. Adds one JSON-LD @graph: the NoiXdev organisation and this docs site,
 *    plus a TechArticle with breadcrumbs on docs pages or the product list on
 *    the start page. The organisation and the SoftwareApplication nodes use
 *    the same @id as on noix.dev, so search and answer engines can join the
 *    docs to the project pages there.
 * 5. Fills "On this page" on the brix functions page, whose headings a component draws and
 *    Starlight therefore cannot see: one entry per package tab, its groups below it. The hash
 *    handling on that page (`FrameworkHash`) picks the tab a link belongs to.
 * 6. Drops the "Edit page" link from generated pages (brix component pages and the functions
 *    reference): they are written by `npm run brix:sync`, so the fix belongs in the brix repo.
 */
const ORG_ID = `${SITE}/#organization`;

const organization = {
  '@type': 'Organization',
  '@id': ORG_ID,
  name: 'NoiXdev',
  url: `${SITE}/`,
  logo: { '@type': 'ImageObject', url: `${SITE}/logo/noixdev-mark.svg` },
  email: 'hello@noix.dev',
  sameAs: [
    'https://github.com/NoiXdev',
    'https://hub.docker.com/u/noixdev',
    'https://sourceforge.net/u/noixdev',
    'https://discord.gg/Wcx8qJ9bXW',
  ],
};

export const onRequest = defineRouteMiddleware((context) => {
  const route = context.locals.starlightRoute;

  // 6. No edit link on generated pages
  if (route.id.startsWith('brix/components/') || route.id === 'brix/reference/functions') {
    route.editUrl = undefined;
  }

  // The not-found page: report it to Marketix (the queue stub is in the site
  // head) and skip the rest, since it has no preview image or article.
  if (route.id === '404') {
    route.head.push({ tag: 'script', attrs: { async: true }, content: "marketix('404')" });
    return;
  }

  const site = context.site ?? new URL('https://docs.noix.dev');
  const abs = (path: string) => new URL(path, site).toString();
  const segments = route.id.split('/').filter(Boolean);
  const product = productBySlug(segments[0]);
  const isHome = route.id === '';
  const data = route.entry.data;
  const pageUrl = abs(context.url.pathname);

  // 1. Title
  const titleEntry = route.head.find((entry) => entry.tag === 'title');
  if (titleEntry && product) titleEntry.content = `${data.title} | ${product.name} | ${DOCS_TITLE}`;
  // The start page's title equals the site title; avoid "NoiXdev Docs | NoiXdev Docs".
  if (titleEntry && isHome) titleEntry.content = `${DOCS_TITLE}: guides for every NoiXdev tool`;

  // 2. Language
  if (product?.lang) {
    route.lang = product.lang;
    const locale = route.head.find((e) => e.tag === 'meta' && e.attrs?.property === 'og:locale');
    if (locale?.attrs) locale.attrs.content = product.lang;
  }
  const inLanguage = product?.lang ?? 'en';

  // 3. Social image
  const image = abs(`/og/${isHome ? 'index' : route.id}.png`);
  const imageAlt = isHome ? DOCS_TITLE : `${data.title}${product ? ` · ${product.name}` : ''} · ${DOCS_TITLE}`;
  route.head.push(
    { tag: 'meta', attrs: { property: 'og:image', content: image } },
    { tag: 'meta', attrs: { property: 'og:image:width', content: '1200' } },
    { tag: 'meta', attrs: { property: 'og:image:height', content: '630' } },
    { tag: 'meta', attrs: { property: 'og:image:alt', content: imageAlt } },
    { tag: 'meta', attrs: { name: 'twitter:image', content: image } },
  );

  // 4. Structured data
  const website = {
    '@type': 'WebSite',
    '@id': abs('/#website'),
    url: abs('/'),
    name: DOCS_TITLE,
    description: 'Guides for every NoiXdev tool.',
    inLanguage: 'en',
    publisher: { '@id': ORG_ID },
  };
  const graph: Record<string, unknown>[] = [organization, website];

  if (isHome) {
    graph.push({
      '@type': 'CollectionPage',
      '@id': `${pageUrl}#page`,
      url: pageUrl,
      name: DOCS_TITLE,
      description: data.description,
      isPartOf: { '@id': website['@id'] },
      primaryImageOfPage: image,
      mainEntity: {
        '@type': 'ItemList',
        name: 'Products with documentation',
        itemListElement: products.map((p, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: `${p.name} documentation`,
          url: abs(p.links[0].href),
        })),
      },
    });
  } else {
    const crumbs = [{ name: DOCS_TITLE, url: abs('/') }];
    if (product) crumbs.push({ name: product.name, url: abs(product.links[0].href) });
    crumbs.push({ name: data.title, url: pageUrl });

    const about = product
      ? {
          '@type': 'SoftwareApplication',
          '@id': product.site ? `${product.site}#software` : abs(`/${product.slug}/#software`),
          name: product.name,
          description: product.tagline,
          ...(product.site ? { url: product.site } : {}),
          ...(product.repo ? { codeRepository: product.repo } : {}),
          publisher: { '@id': ORG_ID },
        }
      : undefined;

    graph.push(
      {
        '@type': 'TechArticle',
        '@id': `${pageUrl}#article`,
        url: pageUrl,
        mainEntityOfPage: pageUrl,
        headline: data.title,
        description: data.description,
        inLanguage,
        image,
        isPartOf: { '@id': website['@id'] },
        author: { '@id': ORG_ID },
        publisher: { '@id': ORG_ID },
        ...(segments.length > 2 ? { articleSection: sectionLabel(segments[1]) } : {}),
        ...(about ? { about } : {}),
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: c.url })),
      },
    );
  }

  // 5. The functions page's table of contents
  if (route.id === 'brix/reference/functions' && route.toc) {
    const data = brixReference as unknown as Record<string, { groups: { id: string; title: string }[] } | undefined>;
    for (const [key, label] of REFERENCE_PACKAGES) {
      route.toc.items.push({
        depth: 2,
        slug: key,
        text: label,
        children: (data[key]?.groups ?? []).map((group) => ({
          depth: 3,
          slug: referenceAnchor(key, group.id),
          text: group.title,
          children: [],
        })),
      });
    }
  }

  route.head.push({
    tag: 'script',
    attrs: { type: 'application/ld+json' },
    content: JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c'),
  });
});

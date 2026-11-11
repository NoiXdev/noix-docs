import { defineRouteMiddleware } from '@astrojs/starlight/route-data';

// Insert the product name into the document <title> so pages with the same
// name across products are distinguishable, e.g.
//   "Requirements | Inventorix | NoiX Docs"
// instead of the default "Requirements | NoiX Docs".
//
// The product is derived from the first path segment (which matches the
// content directory / topic), so no dependency on plugin internals.
const PRODUCTS: Record<string, string> = {
  inventorix: 'Inventorix',
  marketix: 'Marketix',
  macscp: 'macSCP',
  pulsix: 'Pulsix',
  s3manager: 'S3Manager',
  'nfc-keyboard-emulator': 'NFC Keyboard Emulator',
  dotfix: 'dotfix',
  printy: 'Printy',
  'ddev-sync': 'ddev-sync',
  'error-pages': 'Error Pages',
  'infra-collection': 'Infra Collection',
};

const SITE_TITLE = 'NoiX Docs';

export const onRequest = defineRouteMiddleware((context) => {
  // Report the not-found page to Marketix; the queue stub is in the site head.
  if (context.locals.starlightRoute.id === '404') {
    context.locals.starlightRoute.head.push({
      tag: 'script',
      attrs: { async: true },
      content: "marketix('404')",
    });
  }

  const segment = context.url.pathname.split('/').filter(Boolean)[0];
  const product = segment ? PRODUCTS[segment] : undefined;
  // No product (e.g. the splash landing page) → keep the default title.
  if (!product) return;

  const route = context.locals.starlightRoute;
  const titleEntry = route.head.find((entry) => entry.tag === 'title');
  if (!titleEntry) return;

  const pageTitle = route.entry.data.title;
  titleEntry.content = `${pageTitle} | ${product} | ${SITE_TITLE}`;
});

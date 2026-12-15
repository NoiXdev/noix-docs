/**
 * One social preview image per docs page, at /og/<page id>.png
 * (/og/index.png for the start page). The route middleware points
 * og:image and twitter:image at these.
 */
import type { APIRoute, GetStaticPaths } from 'astro';
import { getCollection } from 'astro:content';
import { renderOg } from '../../lib/og';
import { productBySlug, categoryOf } from '../../data/products';

const shorten = (text: string, max = 120): string => {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:.\s]+$/, '')} …`;
};

export const getStaticPaths = (async () => {
  const docs = await getCollection('docs');
  return docs.map((entry) => {
    const product = productBySlug(entry.id.split('/')[0]);
    const isHome = entry.id === 'index';
    return {
      params: { slug: entry.id },
      props: {
        title: isHome ? 'Guides for every NoiXdev tool.' : entry.data.title,
        subtitle: isHome
          ? 'Install, set up and use our software.'
          : entry.data.description
            ? shorten(entry.data.description)
            : undefined,
        label: product?.name,
        accent: product ? categoryOf(product).color : undefined,
      },
    };
  });
}) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const png = await renderOg(props as Parameters<typeof renderOg>[0]);
  return new Response(new Uint8Array(png), { headers: { 'Content-Type': 'image/png' } });
};

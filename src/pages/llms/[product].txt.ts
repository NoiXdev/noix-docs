import type { APIRoute, GetStaticPaths } from 'astro';
import { llmsProduct } from '../../lib/llms';
import { products, productBySlug } from '../../data/products';

export const getStaticPaths = (() => products.map((p) => ({ params: { product: p.slug } }))) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ params }) =>
  new Response(await llmsProduct(productBySlug(params.product)!), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });

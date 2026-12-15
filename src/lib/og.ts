/**
 * Social preview images (1200×630), rendered at build time. Satori turns the
 * layout into an SVG with text as paths, resvg rasterises it — so no fonts
 * need to be installed wherever the build runs.
 */
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import satori from 'satori';
import { Resvg } from '@resvg/resvg-js';

const require = createRequire(import.meta.url);
const fontFile = (w: number) =>
  readFile(require.resolve(`@fontsource/bricolage-grotesque/files/bricolage-grotesque-latin-${w}-normal.woff`));

let fonts: Promise<{ name: string; data: Buffer; weight: 500 | 700 | 800; style: 'normal' }[]> | undefined;
const loadFonts = () =>
  (fonts ??= Promise.all([500, 700, 800].map(async (w) => ({
    name: 'Bricolage',
    data: await fontFile(w),
    weight: w as 500 | 700 | 800,
    style: 'normal' as const,
  }))));

const mark = (stroke: string, size: number) =>
  `data:image/svg+xml;base64,${Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="${size}" height="${size}"><mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="100" height="100"><rect width="100" height="100" fill="#fff"/><path d="M39 61 L61 39" stroke="#000" stroke-width="33"/></mask><path d="M17 17 L83 83" stroke="${stroke}" stroke-width="17" stroke-linecap="round" fill="none" mask="url(#m)"/><path d="M17 83 L83 17" stroke="#00B8C8" stroke-width="17" stroke-linecap="round" fill="none"/></svg>`,
  ).toString('base64')}`;

type Node = { type: string; props: Record<string, unknown> & { children?: unknown } };
const h = (type: string, style: Record<string, unknown>, children?: unknown, extra: Record<string, unknown> = {}): Node => ({
  type,
  props: { style, children, ...extra },
});

export type OgInput = {
  title: string;
  subtitle?: string;
  /** Small label bottom-left, e.g. the product name. */
  label?: string;
  /** Accent colour for the label dot. */
  accent?: string;
};

export async function renderOg({ title, subtitle, label, accent = '#00B8C8' }: OgInput): Promise<Buffer> {
  const ink = '#0E1A2B';
  const tree = h('div', {
    width: '100%', height: '100%', display: 'flex', position: 'relative',
    backgroundColor: '#FDFDFC', fontFamily: 'Bricolage', color: ink,
  }, [
    h('img', { position: 'absolute', right: 70, top: 125 }, undefined, { src: mark('#F5A524', 380), width: 380, height: 380 }),
    h('div', {
      display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
      width: 688, height: 506, marginTop: 64, marginLeft: 72,
    }, [
      h('div', { display: 'flex', alignItems: 'center', fontSize: 40, fontWeight: 700, letterSpacing: -1.4 }, [
        h('span', {}, 'Noi'),
        h('img', { margin: '0 2px' }, undefined, { src: mark('#F5A524', 38), width: 38, height: 38 }),
        h('span', {}, 'dev'),
        h('span', { marginLeft: 14, fontSize: 24, fontWeight: 700, padding: '6px 14px', borderRadius: 999, backgroundColor: '#DDF5F7', color: '#067783' }, 'Docs'),
      ]),
      h('div', { display: 'flex', flexDirection: 'column' }, [
        h('div', { fontSize: title.length > 48 ? 54 : title.length > 26 ? 64 : 84, fontWeight: 800, lineHeight: 1.02, letterSpacing: -3 }, title),
        ...(subtitle ? [h('div', { marginTop: 22, fontSize: 32, fontWeight: 500, lineHeight: 1.25, color: '#4A576C' }, subtitle)] : []),
      ]),
      h('div', { display: 'flex', alignItems: 'center', fontSize: 26, fontWeight: 700 }, [
        ...(label ? [
          h('div', { display: 'flex', alignItems: 'center', padding: '8px 18px 8px 14px', borderRadius: 999, backgroundColor: '#F0F3F7', marginRight: 18 }, [
            h('div', { width: 14, height: 14, borderRadius: 999, backgroundColor: accent, marginRight: 10 }),
            h('span', {}, label),
          ]),
        ] : []),
        h('span', { color: '#4A576C', fontWeight: 500 }, 'docs.noix.dev'),
      ]),
    ]),
  ]);

  const svg = await satori(tree as never, { width: 1200, height: 630, fonts: await loadFonts() });
  return new Resvg(svg, { fitTo: { mode: 'width', value: 1200 } }).render().asPng();
}

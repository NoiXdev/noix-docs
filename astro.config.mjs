// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import starlightLinksValidator from 'starlight-links-validator';

// https://astro.build/config
export default defineConfig({
  site: 'https://docs.noix.dev',
  output: 'static',
  trailingSlash: 'ignore',
  integrations: [
    starlight({
      title: 'NoiX Docs',
      description:
        'Centralized documentation for NoiX products — Inventorix and Marketix.',
      customCss: ['./src/styles/noix.css'],
      social: [
        { icon: 'github', label: 'GitHub', href: 'https://github.com/NoiXdev' },
      ],
      // English-only now; i18n-ready. Add locales here later without restructuring.
      defaultLocale: 'root',
      locales: {
        root: { label: 'English', lang: 'en' },
      },
      // Starlight 0.39+ requires label+items wrapper around autogenerate.
      // One top-level group per product; each autogenerates admin/user/reference.
      sidebar: [
        { label: 'Inventorix', items: [{ autogenerate: { directory: 'inventorix' } }] },
        { label: 'Marketix', items: [{ autogenerate: { directory: 'marketix' } }] },
      ],
      plugins: [starlightLinksValidator()],
    }),
  ],
});

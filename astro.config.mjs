// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import starlightLinksValidator from 'starlight-links-validator';
import starlightSidebarTopics from 'starlight-sidebar-topics';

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
      // Render the product switcher as a dropdown at the top of the sidebar.
      // This Sidebar override wins over the topics plugin's own (the plugin
      // spreads the user `components` after its default).
      components: {
        Sidebar: './src/components/Sidebar.astro',
      },
      // English-only now; i18n-ready. Add locales here later without restructuring.
      defaultLocale: 'root',
      locales: {
        root: { label: 'English', lang: 'en' },
      },
      // No site-wide `sidebar` here on purpose: each product is a self-contained
      // "topic" with its own scoped sidebar (see starlightSidebarTopics below).
      // When you're in Inventorix you see only Inventorix's tree; same for
      // Marketix. A topic switcher at the top of the sidebar moves between them.
      plugins: [
        starlightSidebarTopics(
          [
            {
              label: 'Inventorix',
              link: '/inventorix/admin/introduction/',
              items: [{ autogenerate: { directory: 'inventorix' } }],
            },
            {
              label: 'Marketix',
              link: '/marketix/admin/introduction/',
              items: [{ autogenerate: { directory: 'marketix' } }],
            },
          ],
          {
            // The splash landing page (index.mdx) is not part of any product
            // topic; exclude it so it isn't forced under a topic sidebar.
            exclude: ['/'],
          },
        ),
        starlightLinksValidator(),
      ],
    }),
  ],
});

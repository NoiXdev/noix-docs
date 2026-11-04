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
        'Centralized documentation for NoiX products — Inventorix, Marketix, Pulsix, S3Manager, and NFC Keyboard Emulator.',
      customCss: ['./src/styles/noix.css'],
      social: [
        { icon: 'github', label: 'GitHub', href: 'https://github.com/NoiXdev' },
      ],
      // Insert the product name into the <title> (e.g. "Requirements |
      // Inventorix | NoiX Docs") so same-named pages across products differ.
      routeMiddleware: './src/starlightRouteData.ts',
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
              items: [
                {
                  label: 'admin',
                  items: [
                    { slug: 'inventorix/admin/introduction' },
                    { label: 'installation', items: [{ autogenerate: { directory: 'inventorix/admin/installation' } }] },
                    { label: 'configuration', items: [{ autogenerate: { directory: 'inventorix/admin/configuration' } }] },
                    { slug: 'inventorix/admin/operations' },
                    { slug: 'inventorix/admin/security' },
                  ],
                },
                { label: 'user', items: [{ autogenerate: { directory: 'inventorix/user' } }] },
                { label: 'reference', items: [{ autogenerate: { directory: 'inventorix/reference' } }] },
              ],
            },
            {
              label: 'Marketix',
              link: '/marketix/admin/introduction/',
              items: [
                {
                  label: 'admin',
                  items: [
                    { slug: 'marketix/admin/introduction' },
                    { label: 'installation', items: [{ autogenerate: { directory: 'marketix/admin/installation' } }] },
                    { label: 'configuration', items: [{ autogenerate: { directory: 'marketix/admin/configuration' } }] },
                    { slug: 'marketix/admin/user-and-project-management' },
                    { slug: 'marketix/admin/operations' },
                    { slug: 'marketix/admin/security' },
                  ],
                },
                { label: 'user', items: [{ autogenerate: { directory: 'marketix/user' } }] },
                { label: 'reference', items: [{ autogenerate: { directory: 'marketix/reference' } }] },
              ],
            },
            {
              label: 'Pulsix',
              link: '/pulsix/admin/introduction/',
              items: [
                {
                  label: 'admin',
                  items: [
                    { slug: 'pulsix/admin/introduction' },
                    { label: 'installation', items: [{ autogenerate: { directory: 'pulsix/admin/installation' } }] },
                    { label: 'configuration', items: [{ autogenerate: { directory: 'pulsix/admin/configuration' } }] },
                    { slug: 'pulsix/admin/operations' },
                    { slug: 'pulsix/admin/backups' },
                    { slug: 'pulsix/admin/security' },
                    { slug: 'pulsix/admin/users-and-organizations' },
                    { slug: 'pulsix/admin/shared-resources' },
                  ],
                },
                { label: 'user', items: [{ autogenerate: { directory: 'pulsix/user' } }] },
                { label: 'reference', items: [{ autogenerate: { directory: 'pulsix/reference' } }] },
              ],
            },
            {
              label: 'S3Manager',
              link: '/s3manager/getting-started/introduction/',
              items: [
                { label: 'getting-started', items: [{ autogenerate: { directory: 's3manager/getting-started' } }] },
                { label: 'guide', items: [{ autogenerate: { directory: 's3manager/guide' } }] },
                { label: 'reference', items: [{ autogenerate: { directory: 's3manager/reference' } }] },
              ],
            },
            {
              label: 'NFC Keyboard Emulator',
              link: '/nfc-keyboard-emulator/getting-started/introduction/',
              items: [
                { label: 'getting-started', items: [{ autogenerate: { directory: 'nfc-keyboard-emulator/getting-started' } }] },
                { label: 'guide', items: [{ autogenerate: { directory: 'nfc-keyboard-emulator/guide' } }] },
                { label: 'reference', items: [{ autogenerate: { directory: 'nfc-keyboard-emulator/reference' } }] },
              ],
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

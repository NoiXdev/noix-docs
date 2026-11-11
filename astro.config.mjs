// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import starlightLinksValidator from 'starlight-links-validator';
import starlightSidebarTopics from 'starlight-sidebar-topics';

/**
 * One entry per product. Each `link` is the page the product switcher opens,
 * i.e. that product's first page.
 */
const topics = [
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
    label: 'macSCP',
    link: '/macscp/getting-started/introduction/',
    items: [
      { label: 'getting-started', items: [{ autogenerate: { directory: 'macscp/getting-started' } }] },
      { label: 'guide', items: [{ autogenerate: { directory: 'macscp/guide' } }] },
      { label: 'reference', items: [{ autogenerate: { directory: 'macscp/reference' } }] },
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
    label: 'dotfix',
    link: '/dotfix/getting-started/introduction/',
    items: [
      { label: 'getting-started', items: [{ autogenerate: { directory: 'dotfix/getting-started' } }] },
      { label: 'guide', items: [{ autogenerate: { directory: 'dotfix/guide' } }] },
      { label: 'reference', items: [{ autogenerate: { directory: 'dotfix/reference' } }] },
    ],
  },
  {
    label: 'Printy',
    link: '/printy/getting-started/introduction/',
    items: [
      { label: 'getting-started', items: [{ autogenerate: { directory: 'printy/getting-started' } }] },
      { label: 'guide', items: [{ autogenerate: { directory: 'printy/guide' } }] },
      { label: 'reference', items: [{ autogenerate: { directory: 'printy/reference' } }] },
    ],
  },
  {
    label: 'ddev-sync',
    link: '/ddev-sync/getting-started/introduction/',
    items: [
      { label: 'getting-started', items: [{ autogenerate: { directory: 'ddev-sync/getting-started' } }] },
      { label: 'guide', items: [{ autogenerate: { directory: 'ddev-sync/guide' } }] },
      { label: 'reference', items: [{ autogenerate: { directory: 'ddev-sync/reference' } }] },
    ],
  },
  {
    label: 'Portainer GitHub Runner',
    link: '/portainer-github-runner/getting-started/introduction/',
    items: [
      { label: 'getting-started', items: [{ autogenerate: { directory: 'portainer-github-runner/getting-started' } }] },
      { label: 'guide', items: [{ autogenerate: { directory: 'portainer-github-runner/guide' } }] },
      { label: 'reference', items: [{ autogenerate: { directory: 'portainer-github-runner/reference' } }] },
    ],
  },
  {
    label: 'Infra Collection',
    link: '/infra-collection/getting-started/introduction/',
    items: [
      { label: 'getting-started', items: [{ autogenerate: { directory: 'infra-collection/getting-started' } }] },
      { label: 'guide', items: [{ autogenerate: { directory: 'infra-collection/guide' } }] },
      { label: 'reference', items: [{ autogenerate: { directory: 'infra-collection/reference' } }] },
    ],
  },
  {
    label: 'Error Pages',
    link: '/error-pages/admin/introduction/',
    items: [
      {
        label: 'admin',
        items: [
          { slug: 'error-pages/admin/introduction' },
          { label: 'installation', items: [{ autogenerate: { directory: 'error-pages/admin/installation' } }] },
          { slug: 'error-pages/admin/configuration' },
        ],
      },
      { label: 'reference', items: [{ autogenerate: { directory: 'error-pages/reference' } }] },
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
];

/**
 * A bare product path — /dotfix, /s3manager — has no page of its own, so it
 * answered 404. Anyone who shortens a URL, or follows one from a README,
 * landed on an error instead of the documentation they asked for.
 *
 * Derived from the topics rather than written out, so adding a product
 * cannot leave its root broken.
 */
/** @param {string} link */
const productRoot = (link) => `/${link.split('/').filter(Boolean)[0]}`;
const redirects = {
  ...Object.fromEntries(topics.map((topic) => [productRoot(topic.link), topic.link])),
  // The first ddev-sync pages were folded into the current section but were
  // live for a while, so their old URLs forward to the pages that replaced them.
  '/ddev-sync/getting-started/configuration/': '/ddev-sync/reference/configuration/',
  '/ddev-sync/guide/first-sync/': '/ddev-sync/getting-started/first-sync/',
  '/ddev-sync/reference/commands/': '/ddev-sync/reference/cli/',
  '/ddev-sync/reference/profiles/': '/ddev-sync/guide/frameworks/',
};

// https://astro.build/config
export default defineConfig({
  site: 'https://docs.noix.dev',
  output: 'static',
  redirects,
  trailingSlash: 'ignore',
  integrations: [
    starlight({
      title: 'NoiX Docs',
      description:
        'Centralized documentation for NoiX products — Inventorix, Marketix, macSCP, Pulsix, S3Manager, NFC Keyboard Emulator, dotfix, Printy, ddev-sync, Error Pages, and the Infra Collection for Ansible.',
      customCss: ['./src/styles/noix.css'],
      // Marketix analytics. The stub queues calls made before mx.js loads
      // (e.g. the 404 event pushed in starlightRouteData.ts).
      head: [
        {
          tag: 'script',
          content:
            'window.marketix = window.marketix || function () { (window.marketix.q = window.marketix.q || []).push(arguments); };',
        },
        {
          tag: 'script',
          attrs: {
            defer: true,
            'data-site': '6dppykguj2l2a9qi',
            src: 'https://marketix.dginx-hosting.de/mx.js',
          },
        },
      ],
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
          topics,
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

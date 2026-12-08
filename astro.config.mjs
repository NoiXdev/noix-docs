// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import starlightLinksValidator from 'starlight-links-validator';
import starlightSidebarTopics from 'starlight-sidebar-topics';
// Written by `npm run brix:sync`: the brix playground's groups, in its order.
import brixSidebar from './src/data/brix/sidebar.json' with { type: 'json' };
// Written by `npm run brix:sync`: the functions the brix packages export beside their components.
import brixReference from './src/data/brix/reference/functions.json' with { type: 'json' };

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
        label: 'Administration',
        items: [
          { slug: 'inventorix/admin/introduction' },
          { label: 'Installation', items: [{ autogenerate: { directory: 'inventorix/admin/installation' } }] },
          { label: 'Configuration', items: [{ autogenerate: { directory: 'inventorix/admin/configuration' } }] },
          { slug: 'inventorix/admin/operations' },
          { slug: 'inventorix/admin/security' },
        ],
      },
      { label: 'User manual', items: [{ autogenerate: { directory: 'inventorix/user' } }] },
      { label: 'Reference', items: [{ autogenerate: { directory: 'inventorix/reference' } }] },
    ],
  },
  {
    label: 'Marketix',
    link: '/marketix/admin/introduction/',
    items: [
      {
        label: 'Administration',
        items: [
          { slug: 'marketix/admin/introduction' },
          { label: 'Installation', items: [{ autogenerate: { directory: 'marketix/admin/installation' } }] },
          { label: 'Configuration', items: [{ autogenerate: { directory: 'marketix/admin/configuration' } }] },
          { slug: 'marketix/admin/user-and-project-management' },
          { slug: 'marketix/admin/operations' },
          { slug: 'marketix/admin/security' },
        ],
      },
      { label: 'User manual', items: [{ autogenerate: { directory: 'marketix/user' } }] },
      { label: 'Reference', items: [{ autogenerate: { directory: 'marketix/reference' } }] },
    ],
  },
  {
    label: 'macSCP',
    link: '/macscp/getting-started/introduction/',
    items: [
      { label: 'Getting started', items: [{ autogenerate: { directory: 'macscp/getting-started' } }] },
      { label: 'Guide', items: [{ autogenerate: { directory: 'macscp/guide' } }] },
      { label: 'Reference', items: [{ autogenerate: { directory: 'macscp/reference' } }] },
    ],
  },
  {
    label: 'MacCommander',
    link: '/maccommander/getting-started/introduction/',
    items: [
      { label: 'Getting started', items: [{ autogenerate: { directory: 'maccommander/getting-started' } }] },
      { label: 'Guide', items: [{ autogenerate: { directory: 'maccommander/guide' } }] },
      { label: 'Reference', items: [{ autogenerate: { directory: 'maccommander/reference' } }] },
    ],
  },
  {
    label: 'Radarix',
    link: '/radarix/getting-started/introduction/',
    items: [
      { label: 'Getting started', items: [{ autogenerate: { directory: 'radarix/getting-started' } }] },
      { label: 'User manual', items: [{ autogenerate: { directory: 'radarix/guide' } }] },
      { label: 'Reference', items: [{ autogenerate: { directory: 'radarix/reference' } }] },
    ],
  },
  {
    label: 'Pulsix',
    link: '/pulsix/admin/introduction/',
    items: [
      {
        label: 'Administration',
        items: [
          { slug: 'pulsix/admin/introduction' },
          { label: 'Installation', items: [{ autogenerate: { directory: 'pulsix/admin/installation' } }] },
          { label: 'Configuration', items: [{ autogenerate: { directory: 'pulsix/admin/configuration' } }] },
          { slug: 'pulsix/admin/operations' },
          { slug: 'pulsix/admin/backups' },
          { slug: 'pulsix/admin/security' },
          { slug: 'pulsix/admin/users-and-organizations' },
          { slug: 'pulsix/admin/shared-resources' },
        ],
      },
      { label: 'User manual', items: [{ autogenerate: { directory: 'pulsix/user' } }] },
      { label: 'Reference', items: [{ autogenerate: { directory: 'pulsix/reference' } }] },
    ],
  },
  {
    label: 'S3Manager',
    link: '/s3manager/getting-started/introduction/',
    items: [
      { label: 'Getting started', items: [{ autogenerate: { directory: 's3manager/getting-started' } }] },
      { label: 'Guide', items: [{ autogenerate: { directory: 's3manager/guide' } }] },
      { label: 'Reference', items: [{ autogenerate: { directory: 's3manager/reference' } }] },
    ],
  },
  {
    label: 'dotfix',
    link: '/dotfix/getting-started/introduction/',
    items: [
      { label: 'Getting started', items: [{ autogenerate: { directory: 'dotfix/getting-started' } }] },
      { label: 'Guide', items: [{ autogenerate: { directory: 'dotfix/guide' } }] },
      { label: 'Reference', items: [{ autogenerate: { directory: 'dotfix/reference' } }] },
    ],
  },
  {
    label: 'Printy',
    link: '/printy/getting-started/introduction/',
    items: [
      { label: 'Getting started', items: [{ autogenerate: { directory: 'printy/getting-started' } }] },
      { label: 'Guide', items: [{ autogenerate: { directory: 'printy/guide' } }] },
      { label: 'Reference', items: [{ autogenerate: { directory: 'printy/reference' } }] },
    ],
  },
  {
    label: 'BetterVertTabs',
    link: '/betterverttabs/getting-started/introduction/',
    items: [
      { label: 'Getting started', items: [{ autogenerate: { directory: 'betterverttabs/getting-started' } }] },
      { label: 'Guide', items: [{ autogenerate: { directory: 'betterverttabs/guide' } }] },
      { label: 'Reference', items: [{ autogenerate: { directory: 'betterverttabs/reference' } }] },
    ],
  },
  {
    label: 'ddev-sync',
    link: '/ddev-sync/getting-started/introduction/',
    items: [
      { label: 'Getting started', items: [{ autogenerate: { directory: 'ddev-sync/getting-started' } }] },
      { label: 'Guide', items: [{ autogenerate: { directory: 'ddev-sync/guide' } }] },
      { label: 'Reference', items: [{ autogenerate: { directory: 'ddev-sync/reference' } }] },
    ],
  },
  {
    label: 'Klubkern',
    link: '/klubkern/training/',
    items: [{ autogenerate: { directory: 'klubkern' } }],
  },
  {
    label: 'Portainer GitHub Runner',
    link: '/portainer-github-runner/getting-started/introduction/',
    items: [
      { label: 'Getting started', items: [{ autogenerate: { directory: 'portainer-github-runner/getting-started' } }] },
      { label: 'Guide', items: [{ autogenerate: { directory: 'portainer-github-runner/guide' } }] },
      { label: 'Reference', items: [{ autogenerate: { directory: 'portainer-github-runner/reference' } }] },
    ],
  },
  {
    label: 'Infra Collection',
    link: '/infra-collection/getting-started/introduction/',
    items: [
      { label: 'Getting started', items: [{ autogenerate: { directory: 'infra-collection/getting-started' } }] },
      { label: 'Guide', items: [{ autogenerate: { directory: 'infra-collection/guide' } }] },
      { label: 'Reference', items: [{ autogenerate: { directory: 'infra-collection/reference' } }] },
    ],
  },
  {
    label: 'Error Pages',
    link: '/error-pages/admin/introduction/',
    items: [
      {
        label: 'Administration',
        items: [
          { slug: 'error-pages/admin/introduction' },
          { label: 'Installation', items: [{ autogenerate: { directory: 'error-pages/admin/installation' } }] },
          { slug: 'error-pages/admin/configuration' },
        ],
      },
      { label: 'Reference', items: [{ autogenerate: { directory: 'error-pages/reference' } }] },
    ],
  },
  {
    label: 'NFC Keyboard Emulator',
    link: '/nfc-keyboard-emulator/getting-started/introduction/',
    items: [
      { label: 'Getting started', items: [{ autogenerate: { directory: 'nfc-keyboard-emulator/getting-started' } }] },
      { label: 'Guide', items: [{ autogenerate: { directory: 'nfc-keyboard-emulator/guide' } }] },
      { label: 'Reference', items: [{ autogenerate: { directory: 'nfc-keyboard-emulator/reference' } }] },
    ],
  },
  {
    label: 'brix',
    link: '/brix/getting-started/introduction/',
    items: [
      { label: 'Getting started', items: [{ autogenerate: { directory: 'brix/getting-started' } }] },
      {
        label: 'Components',
        items: brixSidebar.map((group) => ({
          label: group.label,
          items: group.items.map((family) => ({ slug: `brix/components/${family}` })),
        })),
      },
      { label: 'Reference', items: [{ slug: 'brix/reference/functions' }] },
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

/**
 * The link validator reads the ids a page's MDX writes, not the ids a component on it renders, so
 * it cannot see the group headings `<BrixReference />` draws on the functions page. Those anchors
 * are derived from the same data the component draws them from, and a link to exactly one of them
 * is left out of validation. A link to any other hash on that page is still checked, and fails.
 * The whole link is skipped, page path included; the path is held by the sidebar slug instead,
 * which fails the build if the page goes. Write the link with the trailing slash: one without it
 * (`/brix/reference/functions#vue-labels`) is not excluded and fails as an invalid hash.
 */
const brixReferenceAnchors = new Set(
  /** @type {const} */ (['vue', 'react', 'core']).flatMap((framework) => [
    framework,
    ...brixReference[framework].groups.map((group) => `${framework}-${group.id}`),
  ]),
);
/** @param {{ link: string }} link */
const isBrixReferenceAnchor = ({ link }) => {
  const match = /^\/brix\/reference\/functions\/#(.+)$/.exec(link);
  return match !== null && brixReferenceAnchors.has(match[1]);
};

// https://astro.build/config
export default defineConfig({
  site: 'https://docs.noix.dev',
  output: 'static',
  redirects,
  trailingSlash: 'ignore',
  integrations: [
    starlight({
      title: 'NoiXdev Docs',
      description:
        'Guides for every NoiXdev tool: how to install, set up and use our open-source software for the Mac, the desktop, your own server and your development setup.',
      customCss: ['./src/styles/noix.css'],
      favicon: '/favicon.svg',
      head: [
        { tag: 'link', attrs: { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' } },
        { tag: 'meta', attrs: { name: 'theme-color', content: '#0B1524', media: '(prefers-color-scheme: dark)' } },
        { tag: 'meta', attrs: { name: 'theme-color', content: '#FDFDFC', media: '(prefers-color-scheme: light)' } },
        { tag: 'link', attrs: { rel: 'alternate', type: 'text/plain', title: 'llms.txt', href: '/llms.txt' } },
        // Marketix analytics. The stub queues calls made before mx.js loads
        // (e.g. the 404 event pushed in starlightRouteData.ts).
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
        { icon: 'discord', label: 'Discord', href: 'https://discord.gg/Wcx8qJ9bXW' },
        { icon: 'github', label: 'GitHub', href: 'https://github.com/NoiXdev' },
      ],
      // Puts the product name into the <title> and adds social images and
      // structured data to every page (see the file for details).
      routeMiddleware: './src/starlightRouteData.ts',
      // Render the product switcher as a dropdown at the top of the sidebar.
      // This Sidebar override wins over the topics plugin's own (the plugin
      // spreads the user `components` after its default).
      components: {
        Sidebar: './src/components/Sidebar.astro',
        SiteTitle: './src/components/SiteTitle.astro',
        SocialIcons: './src/components/SocialIcons.astro',
        Footer: './src/components/Footer.astro',
        Hero: './src/components/Hero.astro',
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
        starlightLinksValidator({ exclude: isBrixReferenceAnchor }),
      ],
    }),
  ],
});

/**
 * Every product that has documentation here. The start page, page titles,
 * structured data, social images and llms.txt all read from this list, so a
 * new product is added in one place (plus its topic in astro.config.mjs).
 *
 * Taglines and platforms follow the project pages on noix.dev. Public copy:
 * no implementation stack, only what the user touches.
 */
export type Category = 'mac' | 'desktop' | 'selfhosted' | 'devtools';

export interface Product {
  /** First path segment and content folder. */
  slug: string;
  name: string;
  tagline: string;
  category: Category;
  /** Short, user-facing: what it runs on or plugs into. */
  runsOn: string;
  /** Entry points shown on the start page; the first one is the product's start. */
  links: { label: string; href: string }[];
  repo?: string;
  /** Project page on noix.dev, if there is one. */
  site?: string;
  /** Language of the guide, when it is not English. */
  lang?: 'de';
}

export const SITE = 'https://www.noix.dev';
export const DOCS_TITLE = 'NoiXdev Docs';

export const categories: { key: Category; title: string; lead: string; color: string }[] = [
  { key: 'mac', title: 'For the Mac', lead: 'Native apps that feel like they belong on a Mac.', color: '#00B8C8' },
  { key: 'desktop', title: 'For any desktop', lead: 'For Windows, Mac and Linux. Your data stays on your computer.', color: '#F5A524' },
  { key: 'selfhosted', title: 'For teams', lead: 'For small companies, clubs and teams. Runs on your own server.', color: '#FF6B6B' },
  { key: 'devtools', title: 'For developers', lead: 'For anyone who runs servers and builds websites.', color: '#7B61FF' },
];

export const products: Product[] = [
  {
    slug: 'macscp',
    name: 'macSCP',
    tagline: 'Move files to your server the way a Mac app should.',
    category: 'mac',
    runsOn: 'macOS 15+ · SFTP, FTP/FTPS, S3, WebDAV',
    links: [
      { label: 'Getting started', href: '/macscp/getting-started/introduction/' },
      { label: 'Guide', href: '/macscp/guide/sessions/' },
      { label: 'Reference', href: '/macscp/reference/command-line/' },
    ],
    repo: 'https://github.com/NoiXdev/macSCP',
    site: `${SITE}/en/projects/macscp`,
  },
  {
    slug: 'maccommander',
    name: 'MacCommander',
    tagline: 'A fast file manager for the Mac, with two panes if you want them.',
    category: 'mac',
    runsOn: 'macOS 15+ · Apple silicon and Intel · SMB, NFS, AFP, WebDAV',
    links: [
      { label: 'Getting started', href: '/maccommander/getting-started/introduction/' },
      { label: 'Guide', href: '/maccommander/guide/browsing/' },
      { label: 'Reference', href: '/maccommander/reference/keyboard-shortcuts/' },
    ],
    repo: 'https://github.com/NoiXdev/mac-commander',
    site: `${SITE}/en/projects/maccommander`,
  },
  {
    slug: 'radarix',
    name: 'Radarix',
    tagline: "New and updated pull requests and issues, without GitHub's inbox.",
    category: 'mac',
    runsOn: 'macOS 15+ · GitHub',
    links: [
      { label: 'Getting started', href: '/radarix/getting-started/introduction/' },
      { label: 'Guide', href: '/radarix/guide/accounts/' },
      { label: 'Reference', href: '/radarix/reference/settings/' },
    ],
    repo: 'https://github.com/NoiXdev/radarix',
    site: `${SITE}/en/projects/radarix`,
  },
  {
    slug: 'dotfix',
    name: 'dotfix',
    tagline: 'Several Macs, one setup. And nothing changes without your okay.',
    category: 'mac',
    runsOn: 'macOS 13+ · Homebrew, Git',
    links: [
      { label: 'Getting started', href: '/dotfix/getting-started/introduction/' },
      { label: 'Guide', href: '/dotfix/guide/sets/' },
      { label: 'Reference', href: '/dotfix/reference/cli-commands/' },
    ],
    repo: 'https://github.com/NoiXdev/dotfix',
    site: `${SITE}/en/projects/dotfix`,
  },
  {
    slug: 'shotix',
    name: 'Shotix',
    tagline: 'Full-page website screenshots at every size, light and dark.',
    category: 'desktop',
    runsOn: 'macOS 13+ · Windows 10+ · Linux',
    links: [
      { label: 'Getting started', href: '/shotix/getting-started/introduction/' },
      { label: 'Guide', href: '/shotix/guide/collections-and-presets/' },
      { label: 'Reference', href: '/shotix/reference/settings/' },
    ],
    repo: 'https://github.com/NoiXdev/shotix',
    site: `${SITE}/en/projects/shotix`,
  },
  {
    slug: 's3manager',
    name: 'S3Manager',
    tagline: 'Manage your buckets, whichever S3 provider they live with.',
    category: 'desktop',
    runsOn: 'macOS, Windows 10+, Linux',
    links: [
      { label: 'Getting started', href: '/s3manager/getting-started/introduction/' },
      { label: 'Guide', href: '/s3manager/guide/accounts-and-providers/' },
      { label: 'Reference', href: '/s3manager/reference/security-and-data-storage/' },
    ],
    repo: 'https://github.com/NoiXdev/s3Manager',
    site: `${SITE}/en/projects/s3manager`,
  },
  {
    slug: 'betterverttabs',
    name: 'BetterVertTabs',
    tagline: 'Vertical tabs for Firefox, with tiles for your favourite sites.',
    category: 'desktop',
    runsOn: 'Firefox 139+ · Windows, macOS, Linux',
    links: [
      { label: 'Getting started', href: '/betterverttabs/getting-started/introduction/' },
      { label: 'Guide', href: '/betterverttabs/guide/tiles/' },
      { label: 'Reference', href: '/betterverttabs/reference/controls/' },
    ],
    repo: 'https://github.com/NoiXdev/BetterVertTabs',
    site: `${SITE}/en/projects/betterverttabs`,
  },
  {
    slug: 'printy',
    name: 'Printy',
    tagline: 'Whatever lands in the folder comes out of the printer.',
    category: 'desktop',
    runsOn: 'Windows 10+, macOS 13+',
    links: [
      { label: 'Getting started', href: '/printy/getting-started/introduction/' },
      { label: 'Guide', href: '/printy/guide/watched-folders/' },
      { label: 'Reference', href: '/printy/reference/platform-differences/' },
    ],
    repo: 'https://github.com/NoiXdev/printy',
    site: `${SITE}/en/projects/printy`,
  },
  {
    slug: 'nfc-keyboard-emulator',
    name: 'NFC Keyboard Emulator',
    tagline: 'Tap a card, and its number appears in the field.',
    category: 'desktop',
    runsOn: 'macOS, Windows · PC/SC card readers',
    links: [
      { label: 'Getting started', href: '/nfc-keyboard-emulator/getting-started/introduction/' },
      { label: 'Guide', href: '/nfc-keyboard-emulator/guide/readers/' },
      { label: 'Reference', href: '/nfc-keyboard-emulator/reference/supported-hardware/' },
    ],
    repo: 'https://github.com/NoiXdev/nfc-keyboard-emulator',
    site: `${SITE}/en/projects/nfc-keyboard-emulator`,
  },
  {
    slug: 'inventorix',
    name: 'Inventorix',
    tagline: 'Where is that laptop, and who has it right now?',
    category: 'selfhosted',
    runsOn: 'Your own server with Docker · browser',
    links: [
      { label: 'Administration', href: '/inventorix/admin/introduction/' },
      { label: 'User manual', href: '/inventorix/user/getting-started/' },
      { label: 'Reference', href: '/inventorix/reference/environment-variables/' },
    ],
    repo: 'https://github.com/NoiXdev/inventorix',
    site: `${SITE}/en/projects/inventorix`,
  },
  {
    slug: 'marketix',
    name: 'Marketix',
    tagline: 'Short links, QR codes and analytics. On your own server.',
    category: 'selfhosted',
    runsOn: 'Your own server with Docker Compose',
    links: [
      { label: 'Administration', href: '/marketix/admin/introduction/' },
      { label: 'User manual', href: '/marketix/user/getting-started/' },
      { label: 'Reference', href: '/marketix/reference/environment-variables/' },
    ],
    repo: 'https://github.com/NoiXdev/marketix',
    site: `${SITE}/en/projects/marketix`,
  },
  {
    slug: 'pulsix',
    name: 'Pulsix',
    tagline: 'Configure, monitor and alert on your servers. In one tool.',
    category: 'selfhosted',
    runsOn: 'Your own server with Docker Compose · Linux hosts',
    links: [
      { label: 'Administration', href: '/pulsix/admin/introduction/' },
      { label: 'User manual', href: '/pulsix/user/getting-started/' },
      { label: 'Reference', href: '/pulsix/reference/agent-configuration/' },
    ],
    repo: 'https://github.com/NoiXdev/pulsix',
    site: `${SITE}/en/projects/pulsix`,
  },
  {
    slug: 'kontorfix',
    name: 'Kontorfix',
    tagline: 'Your private packages, your customers, one place. On your server.',
    category: 'selfhosted',
    runsOn: 'Your own server with Docker · Composer, npm, pip, Docker',
    links: [
      { label: 'Administration', href: '/kontorfix/admin/introduction/' },
      { label: 'Handbook', href: '/kontorfix/guide/getting-started/' },
      { label: 'Customer portal', href: '/kontorfix/portal/signing-in/' },
      { label: 'Reference', href: '/kontorfix/reference/rest-api/' },
    ],
    repo: 'https://github.com/NoiXdev/kontorfix',
    site: `${SITE}/en/projects/kontorfix`,
  },
  {
    slug: 'hortix',
    name: 'Hortix',
    tagline: 'Label a container. Get encrypted Docker backups.',
    category: 'selfhosted',
    runsOn: 'Your own server with Docker · Docker hosts',
    links: [
      { label: 'Getting started', href: '/hortix/getting-started/introduction/' },
      { label: 'Guide', href: '/hortix/guide/labels/' },
      { label: 'Reference', href: '/hortix/reference/labels/' },
    ],
    repo: 'https://github.com/NoiXdev/hortix',
    site: `${SITE}/en/projects/hortix`,
  },
  {
    slug: 'ddev-sync',
    name: 'ddev-sync',
    tagline: 'Bring production home, without the real customer data.',
    category: 'devtools',
    runsOn: 'DDEV · SSH, Docker, S3',
    links: [
      { label: 'Getting started', href: '/ddev-sync/getting-started/introduction/' },
      { label: 'Guide', href: '/ddev-sync/guide/syncing/' },
      { label: 'Reference', href: '/ddev-sync/reference/configuration/' },
    ],
    repo: 'https://github.com/NoiXdev/ddev-sync',
    site: `${SITE}/en/projects/ddev-sync`,
  },
  {
    slug: 'portainer-github-runner',
    name: 'Portainer GitHub Runner',
    tagline: 'Move that one long CI job onto your own machine.',
    category: 'devtools',
    runsOn: 'Portainer · GitHub Actions',
    links: [
      { label: 'Getting started', href: '/portainer-github-runner/getting-started/introduction/' },
      { label: 'Guide', href: '/portainer-github-runner/guide/how-it-works/' },
      { label: 'Reference', href: '/portainer-github-runner/reference/configuration/' },
    ],
    repo: 'https://github.com/NoiXdev/portainer-github-runner',
    site: `${SITE}/en/projects/portainer-github-runner`,
  },
  {
    slug: 'error-pages',
    name: 'Error Pages',
    tagline: 'Friendly error pages instead of a bare 502.',
    category: 'devtools',
    runsOn: 'Docker · Traefik, ingress-nginx',
    links: [
      { label: 'Introduction', href: '/error-pages/admin/introduction/' },
      { label: 'Installation', href: '/error-pages/admin/installation/docker/' },
      { label: 'Reference', href: '/error-pages/reference/environment/' },
    ],
    repo: 'https://github.com/NoiXdev/error-pages',
    site: `${SITE}/en/projects/error-pages`,
  },
  {
    slug: 'infra-collection',
    name: 'Infra Collection',
    tagline: 'Tested Ansible roles for Linux servers that run Docker.',
    category: 'devtools',
    runsOn: 'Ansible · Linux servers with Docker',
    links: [
      { label: 'Getting started', href: '/infra-collection/getting-started/introduction/' },
      { label: 'Guide', href: '/infra-collection/guide/base/' },
      { label: 'Reference', href: '/infra-collection/reference/variables/' },
    ],
    repo: 'https://github.com/NoiXdev/ansible-collection-infra',
  },
  {
    slug: 'brix',
    name: 'brix',
    tagline: 'Components and themes for Vue and React apps, built on one colour contract.',
    category: 'devtools',
    runsOn: 'Vue 3 · React 19 · Tailwind CSS 4 · installed from npm',
    links: [
      { label: 'Getting started', href: '/brix/getting-started/introduction/' },
      { label: 'Guide', href: '/brix/guide/themes-and-modes/' },
      { label: 'Components', href: '/brix/components/button/' },
      { label: 'Reference', href: '/brix/reference/functions/' },
    ],
    repo: 'https://github.com/NoiXdev/noix-brix',
    site: `${SITE}/en/projects/brix`,
  },
];

export const productBySlug = (slug: string | undefined): Product | undefined =>
  slug ? products.find((p) => p.slug === slug) : undefined;

export const categoryOf = (p: Product) => categories.find((c) => c.key === p.category)!;

/** "getting-started" → "Getting started". */
export const sectionLabel = (folder: string): string => {
  const known: Record<string, string> = { admin: 'Administration', user: 'User manual' };
  if (known[folder]) return known[folder];
  const s = folder.replace(/-/g, ' ');
  return s.charAt(0).toUpperCase() + s.slice(1);
};

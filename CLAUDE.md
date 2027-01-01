# noix-docs: maintenance guide

User documentation for every NoiXdev tool, served at docs.noix.dev (Astro
Starlight). This repo holds **user docs only**. Specs and plans for a product
belong in that product's repo. Design notes for the docs site itself are in
`docs/specs/`.

Much is generated from the pages and `src/data/products.ts`: page titles,
OG images (`/og/<page>.png`), JSON-LD, sitemap, `llms.txt`, `llms-full.txt`,
`llms/<product>.txt` and the start page. Generated does not mean finished,
though. The checklists below list what still has to be done by hand.

## Every page

- Frontmatter `title` **and** `description` (one plain sentence). The
  description is the meta description and the OG subtitle, and it appears in
  llms.txt and JSON-LD.
- Set `sidebar.order` so the sidebar, and therefore llms.txt, reads in a
  sensible order.
- Internal links must resolve: the build fails on broken links
  (starlight-links-validator).
- Moved or renamed a page? Add the old URL to `redirects` in
  `astro.config.mjs`, because people and search engines still have the old one.

## New product

1. `src/content/docs/<product>/` with `getting-started/`, `guide/` and
   `reference/` (or the admin/user/reference split).
2. A topic in `astro.config.mjs`. Use readable group labels such as
   "Getting started" and "User manual", not folder names.
3. An entry in `src/data/products.ts`: name, tagline (copy it from the EN
   project page on noix.dev), area, `runsOn`, entry links, repo, `site`. Set
   `lang: 'de'` if the guide is not in English. The start page, titles,
   JSON-LD, OG images and llms.txt pick it up from there.
4. On noix.dev, set `docs:` on the project (DE + EN) to the new product root,
   and only once this is merged and deployed.

## Product changes

When a tool gets a feature, update its guide in the same cycle. The project
page on noix.dev and the docs must not contradict each other (e.g. protocols
a client supports). If a tagline changes on noix.dev, update `products.ts`
too.

## brix component pages

`src/content/docs/brix/components/` and `src/data/brix/` are generated from
the brix repository's `docs/api/` by `npm run brix:sync` (default source
`../noix-brix/docs/api`, or `--from <path>`). Never edit a table or a data
file by hand: fix the source in brix and sync again.

When brix changes a component's API data, the same piece of work runs
`npm run brix:sync` here and commits the result. Nothing in CI notices docs
that are behind, so `npm run brix:sync -- --check` is how you find out. A new
family gets its page from the sync. Where the Vue and the React package behave
differently, the page gets a `## Notes` section below `<BrixApi />`, written
by hand and checked against the code of both packages; the sync never touches
it. Each playground family page links to its page here, so these pages have to
be live before a playground image that carries the links, and a new family's
link answers 404 until the sync is deployed.

- The sync copies the data, writes the sidebar order and creates a page for a
  new family. Of an existing page it rewrites only the frontmatter's `title`,
  `description` and `sidebar.order`, so a hand-written `## Notes` section below
  `<BrixApi />` survives. It never deletes a page.
- The sync also copies the functions data (`<source>/reference/functions.json`,
  written by `pnpm api` in brix) to `src/data/brix/reference/functions.json`, and
  creates `brix/reference/functions.mdx` when it is missing. Of that page it owns
  the frontmatter's `title`, `description` and `sidebar.order`, as of a family
  page. A source without the file is an error. `<BrixReference />` draws the page,
  and a family page links to its group there when the functions data has one.
  The page has one tab per package: Vue, React and Core (the framework-free package).
  Its "On this page" list is filled from the same data in `src/starlightRouteData.ts`,
  because Starlight cannot see headings a component draws.
- `llms/brix.txt` and `llms-full.txt` expand `<BrixApi />` and
  `<BrixReference />` into the same API as Markdown (`src/lib/brix-api.mjs`).
- A family's usage example (`vue.example`, `react.example`) comes from the data like a table: the
  sync copies it, never edit it here. The page draws it under the package's import line, and
  nothing at all, no heading, when it is `null`. Its "Example" heading is an `h2`
  (the page's first heading level), styled like the `h3`s below it.
- A family that vanished is reported; remove its page by hand and add a
  redirect.
- `npm run brix:sync -- --check` fails when the copy is out of step.
  `npm test` runs the script's suite.

## Copy

- `products.ts` and the start page are public marketing-level copy: no
  implementation stack (no Laravel, Electron, Tauri, React, …). Name what the
  user touches (macOS, Docker, SFTP, DDEV). Inside a guide, technical
  reference such as environment variables or build-from-source may name
  whatever is needed.
- Facts only, taken from the product repo. Short sentences.

## Brand

Mirrors noix.dev. When the brand changes there, update
`src/styles/noix.css` (tokens), `src/components/brand/Mark.astro`,
`src/lib/og.ts`, `public/favicon.svg` and `public/apple-touch-icon.png` here.

## No deployment files or server details

This repository is public, so no compose file for a server, no `deploy/` folder, no setup or
update steps for one, and nothing about the host, its proxy or its registry
login. What builds and publishes the site (the workflows, the `Dockerfile`)
stays. How and where it runs is kept privately.

## Before you commit

```bash
npm run check   # anchors + astro check, 0 errors
npm run build   # link validation must pass
```

After the build, check that `dist/og/` has one image per page and that
`dist/llms.txt` lists the new pages. Look at a changed page in light and dark,
and at phone width. CI runs `astro check` and the build on PRs and on `main`;
the default branch is `develop`.

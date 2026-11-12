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

## Before you commit

```bash
npm run check   # anchors + astro check, 0 errors
npm run build   # link validation must pass
```

After the build, check that `dist/og/` has one image per page and that
`dist/llms.txt` lists the new pages. Look at a changed page in light and dark,
and at phone width. CI runs `astro check` and the build on PRs and on `main`;
the default branch is `develop`.

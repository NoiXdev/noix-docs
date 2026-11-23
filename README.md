# NoiXdev Docs

Guides for every NoiXdev tool, built with
[Astro Starlight](https://starlight.astro.build/) and served at
[docs.noix.dev](https://docs.noix.dev). The look follows
[noix.dev](https://www.noix.dev): same mark, colours and typefaces.

Each product is a self-contained "topic" (its own scoped sidebar, reachable from
the dropdown switcher at the top of the sidebar).

## Local development

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # static build into dist/ (also runs link validation)
npm run check    # astro type/diagnostics check
```

## Structure

```
src/
├── content/docs/              # one folder per product, plus index.mdx (start page)
├── data/products.ts           # product list: name, tagline, area, entry links, repo
├── components/                # Starlight overrides: SiteTitle, Hero, Footer,
│                              # SocialIcons, Sidebar, plus DocsHome (start page)
├── starlightRouteData.ts      # page titles, page language, OG image, JSON-LD
├── lib/og.ts                  # social preview images (satori + resvg)
├── lib/llms.ts                # llms.txt, llms-full.txt, llms/<product>.txt
├── pages/og/[...slug].png.ts  # one preview image per page
└── styles/noix.css            # brand tokens for light and dark
```

## Add a product

1. Create `src/content/docs/<product>/`.
2. Add a matching topic in `astro.config.mjs`.
3. Add an entry to `src/data/products.ts` (name, tagline, area, entry links,
   repo, noix.dev page). The start page, page titles, structured data, preview
   images and llms.txt all pick it up from there.

Public copy names what the user touches (macOS, Docker, SFTP), never the
stack a tool is built with.

## SEO and answer engines

- Canonical URLs, sitemap and `robots.txt` (search and AI crawlers allowed).
- One social preview image per page at `/og/<page>.png`.
- JSON-LD on every page: `Organization` and `WebSite`, plus `TechArticle` and
  `BreadcrumbList` on docs pages (`CollectionPage` with an `ItemList` on the
  start page). Organisation and `SoftwareApplication` use the same `@id` as on
  noix.dev, so both sites link up.
- `/llms.txt` (index), `/llms-full.txt` and `/llms/<product>.txt` (full
  Markdown) for language models.

## Deployment

Docker image built and pushed to Harbor by `.github/workflows/docker.yml` on
every push to `main`; served via the compose stack in [`deploy/`](deploy/).

## Contributing

Each page lives under the product it documents. Internal links must resolve:
broken links fail the build. See `inventorix/reference/contributing-docs` for
the docs style guide.

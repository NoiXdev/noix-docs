# NoiX Docs

Centralized documentation for NoiX products — **Inventorix** and **Marketix** —
built with [Astro Starlight](https://starlight.astro.build/) and served at
[docs.noix.dev](https://docs.noix.dev).

## Local development

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # static build into dist/ (also runs link validation)
npm run check    # astro type/diagnostics check
```

## Structure

```
src/content/docs/
├── index.mdx          # documentation hub
├── inventorix/        # admin/ · user/ · reference/
└── marketix/          # admin/ · user/ · reference/
```

Add a new product by creating `src/content/docs/<product>/` and a matching
sidebar group in `astro.config.mjs`.

## Deployment

Docker image built and pushed to Harbor by `.github/workflows/docker.yml` on
every push to `main`; served via the compose stack in [`deploy/`](deploy/).

## Contributing

Each page lives under the product it documents. Internal links must resolve —
broken links fail the build. See `inventorix/reference/contributing-docs` for
the docs style guide.

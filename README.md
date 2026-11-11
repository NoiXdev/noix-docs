# NoiX Docs

Centralized documentation for NoiX products — **Inventorix**, **Marketix**,
**macSCP**, **Pulsix**, **S3Manager**, **NFC Keyboard Emulator**, **dotfix**,
**Printy**, and **ddev-sync** — built with
[Astro Starlight](https://starlight.astro.build/) and served at
[docs.noix.dev](https://docs.noix.dev).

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
src/content/docs/
├── index.mdx                 # documentation hub
├── inventorix/               # admin/ · user/ · reference/
├── marketix/                 # admin/ · user/ · reference/
├── macscp/                   # getting-started/ · guide/ · reference/
├── pulsix/                   # admin/ · user/ · reference/
├── s3manager/                # getting-started/ · guide/ · reference/
├── nfc-keyboard-emulator/    # getting-started/ · guide/ · reference/
├── dotfix/                   # getting-started/ · guide/ · reference/
├── printy/                   # getting-started/ · guide/ · reference/
└── ddev-sync/                # getting-started/ · guide/ · reference/
```

Add a new product by creating `src/content/docs/<product>/`, adding a matching
topic in `astro.config.mjs`, mapping its slug → display name in
`src/starlightRouteData.ts` (for the page `<title>`), and adding a card to
`src/content/docs/index.mdx`.

## Deployment

Docker image built and pushed to Harbor by `.github/workflows/docker.yml` on
every push to `main`; served via the compose stack in [`deploy/`](deploy/).

## Contributing

Each page lives under the product it documents. Internal links must resolve —
broken links fail the build. See `inventorix/reference/contributing-docs` for
the docs style guide.

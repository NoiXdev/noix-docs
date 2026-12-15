# Contributing to NoiXdev Docs

Thanks for helping. This repo holds the user documentation for every NoiXdev
tool, published at [docs.noix.dev](https://docs.noix.dev). There is a short
version for readers at [docs.noix.dev/contributing/](https://docs.noix.dev/contributing/).

Specs and plans for a product belong in that product's repo, not here.

## Report a mistake

Open an [issue](https://github.com/NoiXdev/noix-docs/issues/new/choose). Name
the page URL, what is wrong and, if you know it, what is right. For a bug in a
tool itself, use the issues of that tool's repo. For questions, use
[Discord](https://discord.gg/Wcx8qJ9bXW).

## Fix it yourself

Every guide page has an "Edit page" link that opens its source on GitHub. The
exception is the generated brix pages, see below. Edit the file, and GitHub
offers to create a fork and a branch for you.

For larger changes, please open an issue first so we can agree on the
approach. Then fork the repo and work locally. Open the pull request against
`develop`, the default branch. `main` is what gets deployed. A maintainer
merges `develop` into `main`.

## Run it locally

You need Node.js 22 or later.

```bash
npm ci
npm run dev      # preview at http://localhost:4321
npm run check    # anchors and type check, must report 0 errors
npm run build    # static build into dist/, also validates every link
npm test         # tests of the sync scripts
```

Look at a changed page in light and dark mode, and at phone width.

## How we write

Every page:

- Frontmatter has a `title` and a `description` (one plain sentence). The
  description is the meta description and the preview image subtitle.
- Set `sidebar.order` so the sidebar reads in a sensible order.
- Internal links must resolve. The build fails on broken links.
- If you move or rename a page, add the old URL to `redirects` in
  `astro.config.mjs`.
- Body headings start at `##`. The title comes from the frontmatter. Blocks of
  `KEY=value` lines use the `ini` code fence.

Copy:

- Facts only, taken from the product repo. Short sentences, plain English.
- Name what the user touches (macOS, Docker, SFTP, DDEV). The start page and
  other public marketing-level copy never name the stack a tool is built with.
  Inside a guide, technical reference such as environment variables may name
  whatever is needed.
- When a tool gets a feature, its guide is updated in the same cycle.

## brix component pages

The pages under `src/content/docs/brix/components/`, the functions reference
`src/content/docs/brix/reference/functions.mdx`, and the data in
`src/data/brix/` are generated from the brix repo by `npm run brix:sync`. The
pages have no "Edit page" link. Do not edit them or the data by hand: fix the source
in the brix repo, and the sync brings it here. Notes written by hand below
`<BrixApi />` are the exception.

## Commit messages

We use [Conventional Commits](https://www.conventionalcommits.org/):

- `docs(ddev-sync): optional files paths`
- `fix(brix): correct the link to the functions reference`
- `chore: update dependencies`

## Licence of contributions

By contributing you agree that your work is licensed like the rest of the repo:
text and images under `src/content/` under [CC BY 4.0](LICENSE-docs), everything
else under the [MIT licence](LICENSE).

## Conduct

Everyone taking part follows the [Code of Conduct](CODE_OF_CONDUCT.md).

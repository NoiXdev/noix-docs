# Public repo: community files and contributing to the docs

Date: 2026-12-15. Status: approved.

## Intent

noix-docs went public on 2026-12-15 (free CI, in line with the other NoiXdev
repos). It should look and behave like the other public repos, and readers of
docs.noix.dev should be able to fix or report a mistake in a page.

## Goals

- The same community files as pulsix, hortix, ddev-sync and the infra
  collection: `LICENSE`, `CODE_OF_CONDUCT.md`, `CONTRIBUTING.md`, a PR
  template and issue forms with a `config.yml`.
- A short public README.
- An "Edit page" link on every hand-written page, pointing at `develop`.
- A page on docs.noix.dev about contributing to the docs, linked from the
  site footer.

## Non-goals

- Rewriting git history. Squashing would not hide anything (the six PRs keep
  the old commits fetchable on GitHub), the secret scan was clean, and it
  would cost a force push plus moving PR #5, `docs/hortix` and local branches.
- A `SECURITY.md`: the docs site has no code that takes input.

## Anti-goals

- Tech-stack names in the README or on the public page (house rule for
  outward-facing text). Build commands live in `CONTRIBUTING.md`.
- An edit link on generated brix pages: their text comes from the brix repo
  (`npm run brix:sync`), so an edit here would be overwritten.

## Approaches

1. **Mirror the house set, dual licence (chosen).** Code under MIT like every
   other repo; the guide text in `src/content/` under CC BY 4.0, the usual
   licence for documentation, which asks for attribution on reuse.
2. Mirror the house set, MIT for everything. Simplest, but MIT is written for
   software and fits prose poorly.
3. Community files only, no site changes. Leaves readers without a way from a
   page to its source.

## Decisions

- `LICENSE` (MIT, "Copyright (c) 2026 NoiXdev") plus `LICENSE-docs` (CC BY 4.0
  for `src/content/`); the README says which applies to what.
- `CODE_OF_CONDUCT.md`: same text as pulsix (Contributor Covenant 2.1,
  conduct@noix.dev).
- Issue forms: "Mistake in the docs" (page URL, what is wrong, what is right)
  and "Missing documentation" (product, what is missing). `config.yml`: blank
  issues off; links to Discord and to the product repos for bugs in a tool.
- PR template: summary, product, checklist from this repo's CLAUDE.md
  (frontmatter, `npm run check`, `npm run build`, redirects, no hand edits to
  brix data, Conventional Commits, targets `develop`).
- `CONTRIBUTING.md`: how to report, how to fix (edit link or fork), local
  setup, house writing rules, branches (`develop` is the default, `main` is
  deployed), brix pages come from the brix repo.
- Starlight `editLink` with base `https://github.com/NoiXdev/noix-docs/edit/develop/`;
  the route middleware clears `editUrl` for `brix/components/*` and
  `brix/reference/functions`.
- New page `src/content/docs/contributing.md` at `/contributing/`, outside the
  product topics (excluded in the topics plugin like the start page), linked
  from the footer.

## Left to the builder

Wording of each file, following the existing pulsix files and the copy rules
in CLAUDE.md.

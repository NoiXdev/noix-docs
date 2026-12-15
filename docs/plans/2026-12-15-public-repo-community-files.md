# Public repo: community files Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give the now-public noix-docs repo the house community files and let readers go from a page to its source.

**Architecture:** Plain files at the repo root and in `.github/`, copied in shape from `NoiXdev/pulsix`. On the site: Starlight's `editLink`, cleared for generated brix pages in the existing route middleware, plus one page outside the product topics.

**Tech Stack:** Astro Starlight 0.40, starlight-sidebar-topics 0.8, GitHub issue forms.

**Spec:** `docs/specs/2026-12-15-public-repo-community-files.md`

## Global Constraints

- Worktree `~/_dev/.worktrees/noix-docs-community`, branch `docs/community-files` off `origin/develop`; PR targets `develop`.
- README and `/contributing/` page: no implementation stack names (no Astro, Starlight, satori, …). `CONTRIBUTING.md` may name commands (`npm run dev`).
- Edit base URL: `https://github.com/NoiXdev/noix-docs/edit/develop/`.
- Copyright line: `Copyright (c) 2026 NoiXdev`. Conduct contact: `conduct@noix.dev`. Discord: `https://discord.gg/Wcx8qJ9bXW`.
- Conventional Commits, footer `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

- A generated brix family page (`/brix/components/<family>/`) shows no edit link; a hand-written brix guide page (e.g. `/brix/getting-started/...`) does. → Task 3 Step 4.
- `/brix/reference/functions/` shows no edit link. → Task 3 Step 4.
- The start page (splash) shows no edit link and still builds. → Task 3 Step 4.
- `/contributing/` builds without the topics plugin complaining, and gets its OG image. → Task 3 Step 4.
- Issue forms are valid YAML GitHub accepts (top-level `name`, `description`, `body`). → Task 2 Step 2.

---

### Task 1: Root community files

**Files:**
- Create: `LICENSE` (MIT, text identical to pulsix except the copyright line)
- Create: `LICENSE-docs` (CC BY 4.0 notice: applies to `src/content/`, attribution "NoiXdev, docs.noix.dev", link to the legal code)
- Create: `CODE_OF_CONDUCT.md` (pulsix text, project name neutral)
- Create: `CONTRIBUTING.md` — sections: Report a mistake; Fix it yourself (edit link / fork, PR against `develop`); Run it locally (`npm ci`, `npm run dev`, `npm run check`, `npm run build`); How we write (from CLAUDE.md "Copy" and "Every page"); brix component pages come from the brix repo; Commit messages; Licence of contributions.
- Modify: `README.md` — what it is, link to docs.noix.dev, how to report/contribute, licences. Drop the structure tree and stack names.

- [ ] **Step 1:** Write the five files.
- [ ] **Step 2:** `grep -n -i -E 'astro|starlight|satori|resvg|node' README.md` → no output.
- [ ] **Step 3:** Commit `docs: add licence, code of conduct and contributing guide`.

### Task 2: Issue forms and PR template

**Files:**
- Create: `.github/ISSUE_TEMPLATE/docs_mistake.yml` — fields: page URL (input, required), what is wrong (textarea, required), what it should say (textarea). Labels `["docs-mistake", "needs-triage"]`.
- Create: `.github/ISSUE_TEMPLATE/missing_docs.yml` — fields: product (dropdown from `products.ts` names + "Other"), what is missing (textarea, required), why you needed it (textarea). Labels `["missing-docs", "needs-triage"]`.
- Create: `.github/ISSUE_TEMPLATE/config.yml` — `blank_issues_enabled: false`; contact links: "Bug in a tool" → `https://github.com/NoiXdev` (open it in that tool's repo), "Question" → Discord.
- Create: `.github/pull_request_template.md` — Summary; Product; checklist: frontmatter `title` and `description`, `sidebar.order`, `npm run check` and `npm run build` pass, redirect for moved pages, no hand edits under `src/data/brix/` or brix component tables, Conventional Commits, targets `develop`.

- [ ] **Step 1:** Write the four files.
- [ ] **Step 2:** `for f in .github/ISSUE_TEMPLATE/*.yml; do npx --yes js-yaml "$f" >/dev/null && echo "$f ok"; done` → every file "ok".
- [ ] **Step 3:** Commit `docs: add issue forms and a pull request template`.

### Task 3: Edit link and contributing page

**Files:**
- Modify: `astro.config.mjs` — `editLink: { baseUrl: 'https://github.com/NoiXdev/noix-docs/edit/develop/' }`; topics plugin `exclude: ['/', '/contributing']`.
- Modify: `src/starlightRouteData.ts` — early in `onRequest`: `route.editUrl = undefined` when `route.id` starts with `brix/components/` or equals `brix/reference/functions`; mention it as point 6 in the header comment.
- Create: `src/content/docs/contributing.md` — title "Contributing to the docs", one-sentence description; how to report, how to edit, what happens to a PR, house writing rules in short, brix pages note. No stack names.
- Modify: `src/components/Footer.astro` — link "Contribute" → `/contributing/` in `.nx-links`.

- [ ] **Step 1:** Make the four changes.
- [ ] **Step 2:** `npm run check` → 0 errors.
- [ ] **Step 3:** `npm run build` → passes (link validation included).
- [ ] **Step 4:** Verify in `dist/`:
  - `grep -l 'noix-docs/edit/develop/src/content/docs/pulsix' dist/pulsix/**/index.html | head -1` → a file.
  - `grep -c 'noix-docs/edit/' dist/brix/components/*/index.html | grep -v ':0' ` → no output.
  - `grep -c 'noix-docs/edit/' dist/brix/reference/functions/index.html` → `0`.
  - `grep -c 'noix-docs/edit/' dist/index.html` → `0`.
  - `ls dist/og/contributing.png` and `grep -c 'Contribute' dist/index.html` → exists, ≥1.
- [ ] **Step 5:** Commit `feat: link every page to its source and add a contributing page`.

### Task 4: Ship

- [ ] **Step 1:** Look at `/contributing/` and a pulsix page in light, dark and at phone width (preview server).
- [ ] **Step 2:** Commit the spec and this plan: `docs: spec and plan for the public repo files`.
- [ ] **Step 3:** Push `docs/community-files`, open the PR against `develop`, wait for "Astro build".

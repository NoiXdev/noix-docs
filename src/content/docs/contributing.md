---
title: Contributing to the docs
description: How to report a mistake in these docs, fix it yourself and what happens to your pull request.
---

These docs are open. If you find a mistake or a gap, you can tell us or fix it
yourself. The source is on [GitHub](https://github.com/NoiXdev/noix-docs).

## Report a mistake

Open an [issue](https://github.com/NoiXdev/noix-docs/issues/new/choose). Name
the page URL, what is wrong and, if you know it, what is right.

- For a bug in a tool itself, use the issues of that tool's repository.
- For questions, ask on [Discord](https://discord.gg/Wcx8qJ9bXW).

## Fix it yourself

Every guide page has an "Edit page" link at the bottom. It opens the page's source on
GitHub. Change the text, and GitHub offers to create a fork and a branch for
you. Then open a pull request.

For larger changes, fork the repository and work on your own machine. The
[contributing guide](https://github.com/NoiXdev/noix-docs/blob/develop/CONTRIBUTING.md)
on GitHub explains how to preview the site locally. For anything bigger than a
small fix, please open an issue first so we can agree on the approach.

## What happens to your pull request

Pull requests go against the `develop` branch. A maintainer reads your change,
may ask for edits, and merges it. Later `develop` is merged into `main`, which
is what you see on this site. Commit messages follow
[Conventional Commits](https://www.conventionalcommits.org/), for example
`docs(ddev-sync): optional files paths`.

## How we write

- Every page has a title and a one-sentence description.
- Facts only, taken from the tool itself. Short sentences, plain English.
- Name what the reader touches, such as macOS, Docker or SFTP. Marketing-level
  copy never names the technology a tool is built with.
- Internal links must resolve. If you move a page, the old address needs a
  redirect.
- When a tool gets a feature, its guide is updated in the same cycle.

## brix component pages

The component pages of brix, and the functions reference, are generated from the
brix repository. They have no "Edit page" link. To fix one, change the source in
the brix repository. The next sync brings the change here.

## Your contribution

By contributing you agree that your work is licensed like the rest of the
repository: text and images under CC BY 4.0, everything else under the MIT
licence. Everyone taking part follows the
[Code of Conduct](https://github.com/NoiXdev/noix-docs/blob/develop/CODE_OF_CONDUCT.md).

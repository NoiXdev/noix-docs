---
title: Packages and exports
description: Every entry point of the three packages, every peer dependency with its version range, and what shipping source rather than a build means for your toolchain.
sidebar:
  order: 2
---

The `exports` map of each package **is** its public API. A path listed here is one you may import; anything else inside a package is private and may move without that counting as a breaking change. Everything on this page was read from the three package manifests on 2026-12-05.

## Requirements

|                  |                                                                                  |
| ---------------- | -------------------------------------------------------------------------------- |
| **Node**         | 22 or newer                                                                      |
| **Vue**          | 3.5 (`^3.5.44`), a required peer of `@noix-dev/brix-vue`                         |
| **TypeScript**   | `^5.8.3`, a required peer of `@noix-dev/brix-vue` — the package ships TypeScript |
| **Tailwind CSS** | 4 (`^4.3.4`), a required peer of `@noix-dev/brix-tokens`                         |

## `@noix-dev/brix-tokens`

CSS only: the role contract, the themes, light and dark, the density rules and the Tailwind wiring.

| Import path                               | What it is                                             |
| ----------------------------------------- | ------------------------------------------------------ |
| `@noix-dev/brix-tokens`                   | the entry stylesheet — roles, density, Tailwind itself |
| `@noix-dev/brix-tokens/themes/<name>.css` | one theme: `kingfisher`, `graphite` or `noix`          |
| `@noix-dev/brix-tokens/fonts.css`         | fetches the font family the shipped themes name        |
| `@noix-dev/brix-tokens/contrast`          | the contrast maths — parsing a colour, a ratio, a wash |
| `@noix-dev/brix-tokens/canvasColor`       | resolving a role to a value for a canvas               |
| `@noix-dev/brix-tokens/perceptual`        | perceptual distance (ΔEok) and simulated dichromacies  |
| `@noix-dev/brix-tokens/package.json`      | the manifest                                           |

Its one dependency is `tw-animate-css`.

:::note[Two files inside the package that are not exported]
`src/contract.json` (the role list) and `src/themes/registry.json` (the theme index) ship inside the installed package, so you can read them off disk — but neither is an `exports` subpath, so importing either fails with `ERR_PACKAGE_PATH_NOT_EXPORTED`. Resolving `@noix-dev/brix-tokens/package.json` and joining the path works today and is **not** a supported interface. Exporting the two, and shipping a theme check a consumer can run, is a named next step. See [Writing a theme of your own](/brix/guide/themes-and-modes/#writing-a-theme-of-your-own).
:::

## `@noix-dev/brix-core`

Framework-free TypeScript. Applying the appearance needs no Vue at all; the label contract does, which is why Vue is an *optional* peer here.

| Import path                              | What it is                                                                        |
| ---------------------------------------- | --------------------------------------------------------------------------------- |
| `@noix-dev/brix-core`                    | everything: appearance, labels, the toast queue, and the small shared value types |
| `@noix-dev/brix-core/appearance`         | the appearance helpers alone, with no Vue in the path                             |
| `@noix-dev/brix-core/catalogues/en.json` | the English label catalogue — public API, not an internal                         |
| `@noix-dev/brix-core/catalogues/de.json` | the German label catalogue                                                        |
| `@noix-dev/brix-core/package.json`       | the manifest                                                                      |

It has no runtime dependencies at all.

## `@noix-dev/brix-vue`

The Vue components. Forty-nine families come from the root entry point and eight have their own; a ninth door opens one component of a family the root otherwise carries whole.

| Import path                            | What it is                                                                                          |
| -------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `@noix-dev/brix-vue`                   | the 49 barrel families, plus `cn`, `createSessionMonitor`, `createUpdateCheck` and the public types |
| `@noix-dev/brix-vue/styles.css`        | the Tailwind source declaration — **required** if you use the components                            |
| `@noix-dev/brix-vue/date-picker`       | `DatePicker`, `UntilDatePicker`, `provideDateFieldGuard`                                            |
| `@noix-dev/brix-vue/date-range-picker` | `DateRangePicker`                                                                                   |
| `@noix-dev/brix-vue/date-time-picker`  | `DateTimePicker`                                                                                    |
| `@noix-dev/brix-vue/image-crop-dialog` | `ImageCropDialog`                                                                                   |
| `@noix-dev/brix-vue/image-upload`      | `ImageUpload`                                                                                       |
| `@noix-dev/brix-vue/rich-editor`       | `RichEditor`                                                                                        |
| `@noix-dev/brix-vue/code-editor`       | `CodeEditor`, `SYNTAX_ROLES`, `syntaxHighlighting`                                                  |
| `@noix-dev/brix-vue/chart`             | `BarChart`, `StackedBarChart`, `SERIES_ROLES`                                                       |
| `@noix-dev/brix-vue/comment-composer`  | `CommentComposer` — the one part of the comments family that reaches a library                      |
| `@noix-dev/brix-vue/package.json`      | the manifest                                                                                        |

Its own dependencies — which you do not install yourself — are `reka-ui`, `class-variance-authority`, `clsx`, `tailwind-merge` and `@vueuse/core`, plus the two sibling brix packages.

### Required peers

| Peer         | Range     |
| ------------ | --------- |
| `vue`        | `^3.5.44` |
| `typescript` | `^5.8.3`  |

### Optional peers, by the door that needs them

Install one of these only if you import the path beside it. An application that imports none of the nine doors installs none of them.

| Import path                                                                                                             | Optional peers                                                                                                                                   |
| ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `@noix-dev/brix-vue/date-picker`<br />`@noix-dev/brix-vue/date-range-picker`<br />`@noix-dev/brix-vue/date-time-picker` | `@internationalized/date` `^3.12.4`                                                                                                              |
| `@noix-dev/brix-vue/image-crop-dialog`<br />`@noix-dev/brix-vue/image-upload`                                           | `cropperjs` `^2.3.1`                                                                                                                             |
| `@noix-dev/brix-vue/rich-editor`<br />`@noix-dev/brix-vue/comment-composer`                                             | `@tiptap/vue-3` `^3.35.1`, `@tiptap/starter-kit` `^3.35.1`, `@tiptap/extension-link` `^3.35.1`                                                   |
| `@noix-dev/brix-vue/code-editor`                                                                                        | `codemirror` `^6.0.2`, `@codemirror/state` `^6.7.6`, `@codemirror/view` `^6.44.2`, `@codemirror/language` `^6.13.1`, `@lezer/highlight` `^1.2.5` |
| `@noix-dev/brix-vue/chart`                                                                                              | `chart.js` `^4.6.1`, `vue-chartjs` `^5.3.4`                                                                                                      |

`@internationalized/date` is the one of these that is in your dependency tree whether you declare it or not, transitively through `reka-ui`. Declare it anyway if you render a date field: the three doors rely on you doing so, and a transitive copy is not a contract.

A code grammar is **not** on this list. The code editor takes a language through `extensions`, so `@codemirror/lang-html` and its siblings are yours to install and are not peers of brix at all.

## Ships source, not a build

There is no `dist` and no compile step. Each package's `files` names `src`, and the `exports` map points straight at source: `.css` in the tokens package, `.ts` and `.css` in the components package, `.ts` and the two label catalogues in core. The test suites are the one thing deliberately left out of the published tarball.

Three consequences:

- **Your toolchain compiles brix.** Your bundler compiles the Vue components, and your Tailwind compiles their classes — which is exactly what lets a theme, a colour mode and an accent set all change the same utility at runtime, with no rebuild.
- **A syntax your toolchain cannot read is a breaking change**, so the package is conservative about what it writes.
- **Tailwind has to be told where the components are**, because it never scans `node_modules`. That is what `@noix-dev/brix-vue/styles.css` is, and why all three stylesheet lines must sit in one CSS file — see [the stylesheet](/brix/getting-started/installation/#the-stylesheet).

## Next steps

- [Importing components](/brix/getting-started/importing-components/) — the narrative version of the table above.
- [Component families](/brix/reference/component-families/) — what each family is for, with its playground page.

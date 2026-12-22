---
title: Packages and exports
description: Every entry point of the four packages, every peer dependency with its version range, and what shipping source rather than a build means for your toolchain.
sidebar:
  order: 2
---

The `exports` map of each package **is** its public API. A path listed here is one you may import. Anything else inside a package is private and may move without that counting as a breaking change. Everything on this page was read from the four package manifests on 2026-12-10.

## Requirements

|                  |                                                                                                       |
| ---------------- | ----------------------------------------------------------------------------------------------------- |
| **Node**         | 22 or newer                                                                                           |
| **Tailwind CSS** | 4 (`^4.3.4`), a required peer of `@noix-dev/brix-tokens`                                              |
| **Vue**          | 3.5 (`^3.5.44`), a required peer of `@noix-dev/brix-vue`                                              |
| **React**        | 19 (`^19.0.0`, with `react-dom` `^19.0.0`), required peers of `@noix-dev/brix-react`                  |
| **TypeScript**   | `^5.8.3`, a required peer of both component packages, because they ship TypeScript                    |

`@noix-dev/brix-tokens` and `@noix-dev/brix-core` need no framework.

## `@noix-dev/brix-tokens`

The role contract, the themes, light and dark, the density rules, the Tailwind wiring, and a check for your own theme.

| Import path                               | What it is                                                         |
| ----------------------------------------- | ------------------------------------------------------------------ |
| `@noix-dev/brix-tokens`                   | the entry stylesheet: roles, density, Tailwind itself              |
| `@noix-dev/brix-tokens/wiring.css`        | the wiring, without Tailwind's entry and without the page rules, for a page without Preflight |
| `@noix-dev/brix-tokens/shadow.css`        | Tailwind's starting values, for a shadow root only, beside the entry |
| `@noix-dev/brix-tokens/themes/<name>.css` | one theme: `kingfisher`, `graphite` or `noix`                      |
| `@noix-dev/brix-tokens/themes/registry.json` | the themes that ship, by name                                   |
| `@noix-dev/brix-tokens/contract.json`     | the roles, and every pairing the contract measures                 |
| `@noix-dev/brix-tokens/theme-check`       | `checkTheme` and `formatThemeReport`, to test a theme of your own  |
| `@noix-dev/brix-tokens/fonts.css`         | fetches the font family the shipped themes name; import it first in your stylesheet, or the build drops it |
| `@noix-dev/brix-tokens/contrast`          | the contrast maths: parsing a colour, a ratio, a wash              |
| `@noix-dev/brix-tokens/canvasColor`       | resolving a role to a value for a canvas                           |
| `@noix-dev/brix-tokens/perceptual`        | perceptual distance (ΔEok) and simulated dichromacies              |
| `@noix-dev/brix-tokens/accent`            | an accent derived from one colour at run time, with a report       |
| `@noix-dev/brix-tokens/package.json`      | the manifest                                                       |

Its one dependency is `tw-animate-css`. See [Check your theme](/brix/guide/themes-and-modes/#check-your-theme) for the theme check, and [An accent from one colour](/brix/guide/themes-and-modes/#an-accent-from-one-colour) for the accent.

## `@noix-dev/brix-core`

Framework-free TypeScript, with no framework peer and no dependencies. It applies the appearance and holds the label contract, the toast store and the helpers both component packages share.

| Import path                              | What it is                                                         |
| ---------------------------------------- | ------------------------------------------------------------------ |
| `@noix-dev/brix-core`                    | everything: appearance, labels, the toast store and shared helpers |
| `@noix-dev/brix-core/appearance`         | the appearance helpers alone                                       |
| `@noix-dev/brix-core/catalogues/en.json` | the English label catalogue: public API, not an internal           |
| `@noix-dev/brix-core/catalogues/de.json` | the German label catalogue                                         |
| `@noix-dev/brix-core/catalogues/<lang>/<family>.json` | one family's slice of a catalogue, `de` or `en` ([Wording and labels](/brix/guide/labels/#a-language-per-family)) |
| `@noix-dev/brix-core/package.json`       | the manifest                                                       |

Providing labels to a component tree and reading the toast queue are the component package's job. Those functions come from `@noix-dev/brix-vue` or `@noix-dev/brix-react`, not from the core. The [functions reference](/brix/reference/functions/) lists what each package exports.

## `@noix-dev/brix-vue`

The Vue components. Ninety-two of the 103 families come from the main entry point and eleven have their own. A twelfth path opens one component of a family the main entry point otherwise carries.

| Import path                            | What it is                                                                                     |
| -------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `@noix-dev/brix-vue`                   | the 92 families, plus `cn`, `createUiLabels`, `provideUiLabels`, `useUiLabels`, `useToasts`, `useBreakpoint`, `createSessionMonitor`, `createUpdateCheck` and the public types |
| `@noix-dev/brix-vue/styles.css`        | the Tailwind source declaration: **required** if you use the components                        |
| `@noix-dev/brix-vue/date-picker`       | `DatePicker`, `UntilDatePicker`, `provideDateFieldGuard`                                       |
| `@noix-dev/brix-vue/date-range-picker` | `DateRangePicker`                                                                              |
| `@noix-dev/brix-vue/date-time-picker`  | `DateTimePicker`                                                                               |
| `@noix-dev/brix-vue/image-crop-dialog` | `ImageCropDialog`                                                                              |
| `@noix-dev/brix-vue/image-upload`      | `ImageUpload`                                                                                  |
| `@noix-dev/brix-vue/rich-editor`       | `RichEditor`                                                                                   |
| `@noix-dev/brix-vue/code-editor`       | `CodeEditor`, `SYNTAX_ROLES`, `syntaxHighlighting`                                             |
| `@noix-dev/brix-vue/chart`             | `BarChart`, `StackedBarChart`, `LineChart`, `SERIES_ROLES`                                     |
| `@noix-dev/brix-vue/calendar-view`     | `CalendarView`                                                                                 |
| `@noix-dev/brix-vue/month-navigator`   | `MonthNavigator`                                                                               |
| `@noix-dev/brix-vue/comment-composer`  | `CommentComposer`: the one part of the comments family that reaches a library                  |
| `@noix-dev/brix-vue/qr-code`           | `QrCode`                                                                                       |
| `@noix-dev/brix-vue/package.json`      | the manifest                                                                                   |

Its own dependencies, which you do not install yourself, are `reka-ui`, `class-variance-authority`, `clsx`, `tailwind-merge` and `@vueuse/core`, plus `@noix-dev/brix-tokens` and `@noix-dev/brix-core`.

### Required peers

| Peer         | Range     |
| ------------ | --------- |
| `vue`        | `^3.5.44` |
| `typescript` | `^5.8.3`  |

### Optional peers, by the door that needs them

Install one of these only if you import the path beside it. An application that imports none of the twelve doors installs none of them.

| Import path                                                                                                             | Optional peers                                                                                                                                   |
| ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `@noix-dev/brix-vue/date-picker`<br />`@noix-dev/brix-vue/date-range-picker`<br />`@noix-dev/brix-vue/date-time-picker`<br />`@noix-dev/brix-vue/calendar-view`<br />`@noix-dev/brix-vue/month-navigator` | `@internationalized/date` `^3.12.4`                                                                                                              |
| `@noix-dev/brix-vue/image-crop-dialog`<br />`@noix-dev/brix-vue/image-upload`                                           | `cropperjs` `^2.3.1`                                                                                                                             |
| `@noix-dev/brix-vue/rich-editor`<br />`@noix-dev/brix-vue/comment-composer`                                             | `@tiptap/vue-3` `^3.35.1`, `@tiptap/starter-kit` `^3.35.1`, `@tiptap/extension-link` `^3.35.1`; for the editor's presets also `@tiptap/extension-mention`, `@tiptap/suggestion`, `@tiptap/extension-table`, `@tiptap/extension-image` and `@tiptap/pm`, each `^3.35.1` |
| `@noix-dev/brix-vue/code-editor`                                                                                        | `codemirror` `^6.0.2`, `@codemirror/state` `^6.7.6`, `@codemirror/view` `^6.44.2`, `@codemirror/language` `^6.13.1`, `@lezer/highlight` `^1.2.5`; for `diagnostics` also `@codemirror/lint` `^6.9.8` |
| `@noix-dev/brix-vue/chart`                                                                                              | `chart.js` `^4.6.1`, `vue-chartjs` `^5.3.4`                                                                                                      |
| `@noix-dev/brix-vue/qr-code`                                                                                            | `uqr` `^0.1.3`                                                                                                                                   |

`@internationalized/date` is the one of these that is in your dependency tree whether you declare it or not, transitively through `reka-ui`. Declare it anyway if you render a date field, a calendar view or a month navigator: the five doors rely on you doing so, and a transitive copy is not a contract.

A code grammar is **not** on this list. The code editor takes a language through `extensions`, so `@codemirror/lang-html` and its siblings are yours to install and are not peers of brix at all.

## `@noix-dev/brix-react`

The React components. It holds all 103 families, split as in Vue: 92 come from the main entry point and eleven have their own, and a twelfth path opens one component of the comments family.

| Import path                         | What it is                                                                                                   |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `@noix-dev/brix-react`              | the 92 families, plus `cn`, `UiLabelsProvider`, `useUiLabels`, `useToasts`, `useBreakpoint`, `createUpdateCheck`, `createSessionMonitor`, `useSessionMonitor` and the public types |
| `@noix-dev/brix-react/styles.css`   | the Tailwind source declaration: **required** if you use the components                                      |
| `@noix-dev/brix-react/date-picker`  | `DatePicker`, `UntilDatePicker`, `provideDateFieldGuard`                                                     |
| `@noix-dev/brix-react/date-range-picker` | `DateRangePicker`                                                                                       |
| `@noix-dev/brix-react/date-time-picker` | `DateTimePicker`                                                                                         |
| `@noix-dev/brix-react/image-crop-dialog` | `ImageCropDialog`                                                                                       |
| `@noix-dev/brix-react/image-upload` | `ImageUpload`                                                                                                |
| `@noix-dev/brix-react/rich-editor`  | `RichEditor`                                                                                                 |
| `@noix-dev/brix-react/code-editor`  | `CodeEditor`, `SYNTAX_ROLES`, `syntaxHighlighting`                                                           |
| `@noix-dev/brix-react/chart`        | `BarChart`, `StackedBarChart`, `LineChart`, `SERIES_ROLES`                                                   |
| `@noix-dev/brix-react/calendar-view` | `CalendarView`                                                                                              |
| `@noix-dev/brix-react/month-navigator` | `MonthNavigator`                                                                                          |
| `@noix-dev/brix-react/comment-composer` | `CommentComposer`: the one part of the comments family that reaches a library                            |
| `@noix-dev/brix-react/qr-code`      | `QrCode`                                                                                                     |
| `@noix-dev/brix-react/package.json` | the manifest                                                                                                 |

Its own dependencies, which you do not install yourself, are `radix-ui`, `class-variance-authority`, `clsx` and `tailwind-merge`, plus `@noix-dev/brix-tokens` and `@noix-dev/brix-core`.

### Required peers

| Peer         | Range     |
| ------------ | --------- |
| `react`      | `^19.0.0` |
| `react-dom`  | `^19.0.0` |
| `typescript` | `^5.8.3`  |

### Optional peers, by the door that needs them

Install one of these only if you import the path beside it. An application that imports none of the twelve doors installs none of them.

| Import path                                                                       | Optional peers                                                                                                                                   |
| --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `@noix-dev/brix-react/date-picker`<br />`@noix-dev/brix-react/date-range-picker`<br />`@noix-dev/brix-react/date-time-picker`<br />`@noix-dev/brix-react/calendar-view`<br />`@noix-dev/brix-react/month-navigator` | `react-aria` `^3.54.0`, `react-stately` `^3.52.0`, `@internationalized/date` `^3.12.4`                                                      |
| `@noix-dev/brix-react/image-crop-dialog`<br />`@noix-dev/brix-react/image-upload` | `cropperjs` `^2.3.1`                                                                                                                             |
| `@noix-dev/brix-react/rich-editor`<br />`@noix-dev/brix-react/comment-composer`   | `@tiptap/core` `^3.35.1`, `@tiptap/starter-kit` `^3.35.1`, `@tiptap/extension-link` `^3.35.1`; for the editor's presets also `@tiptap/extension-mention`, `@tiptap/suggestion`, `@tiptap/extension-table`, `@tiptap/extension-image` and `@tiptap/pm`, each `^3.35.1` |
| `@noix-dev/brix-react/code-editor`                                                | `codemirror` `^6.0.2`, `@codemirror/state` `^6.7.6`, `@codemirror/view` `^6.44.2`, `@codemirror/language` `^6.13.1`, `@lezer/highlight` `^1.2.5`; for `diagnostics` also `@codemirror/lint` `^6.9.8` |
| `@noix-dev/brix-react/chart`                                                      | `chart.js` `^4.6.1`                                                                                                                              |
| `@noix-dev/brix-react/qr-code`                                                    | `uqr` `^0.1.3`                                                                                                                                   |

There is no wrapper package among them: the React package takes `@tiptap/core` where the Vue package takes `@tiptap/vue-3`, and has no counterpart of `vue-chartjs`. As in Vue, a code grammar is not a peer.

The date doors and the calendar view need `react-aria` and `react-stately` beside `@internationalized/date`, because the React calendar is built on them. In Vue the date library is always in your dependency tree, because `reka-ui` depends on it. In React nothing the main entry point uses brings it, so you install the three packages yourself.

`react-aria` 3.54.0 depends on `react-stately` at exactly 3.52.0. Install the `react-stately` version your `react-aria` depends on, so that your application has one copy of it.

## Ships source, not a build

There is no `dist` and no compile step. Each package's `files` names `src`, and the `exports` map points straight at source: `.css`, `.ts` and `.json` in the tokens package, `.ts` and the label catalogues, whole and per family, in the core, `.ts` and `.css` in the two component packages, whose `.ts` entry points re-export the `.vue` or `.tsx` component files. The test suites are left out of the published tarballs.

Three consequences:

- **Your toolchain compiles brix.** Your bundler compiles the components, and your Tailwind compiles their classes. That is what lets a theme, a colour mode and an accent set all change the same utility at runtime, with no rebuild.
- **A syntax your toolchain cannot read is a breaking change**, so the packages are conservative about what they write.
- **Tailwind has to be told where the components are**, because it never scans `node_modules`. That is what each component package's `styles.css` is, and why all three stylesheet lines must sit in one CSS file. See [the stylesheet](/brix/getting-started/installation/#set-up-the-stylesheet).

## Next steps

- [Importing components](/brix/getting-started/importing-components/): the narrative version of the tables above.
- The [component reference](/brix/components/button/): props, events and slots of every family.
- The [functions reference](/brix/reference/functions/): the functions, hooks and constants beside the components.

---
title: Wording and labels
description: One label contract behind every string the components render, how to override it, how to load a language per family, and the three defaults it does not reach.
sidebar:
  order: 4
---

brix components render text of their own: what a table says when it has no rows, what a pager's range reads, what a session warning asks. All of it comes from **one contract**, so an application can supply its own wording — or another language — in one place.

The defaults are English. A German and a Polish catalogue ship beside them.

## Providing your own wording

The provider comes from the component package, not from `@noix-dev/brix-core`.

**Vue:**

```ts
import { provideUiLabels } from '@noix-dev/brix-vue';

// In a component above the brix components whose wording you want to change.
provideUiLabels({
  tableEmpty: 'Nothing to show here yet',
  pagerRange: '{from}–{to} of {total}',
});
```

The source may be reactive, a ref or a getter, so wording can follow a language the user switches at runtime without remounting anything.

To install the wording once for the whole application, from a place with no component setup such as a framework's plugin file, use the plugin instead:

```ts
import { createUiLabels } from '@noix-dev/brix-vue';
import de from '@noix-dev/brix-core/catalogues/de.json';

app.use(createUiLabels(de));
```

It takes a value, a ref or a getter too, so switching the locale updates every component. A `provideUiLabels` further down replaces the application's wording for its own subtree, under the rule in the note below.

**React:**

```tsx
import { UiLabelsProvider } from '@noix-dev/brix-react';

<UiLabelsProvider labels={{ tableEmpty: 'Nothing to show here yet' }}>
  <App />
</UiLabelsProvider>;
```

React has no application plugin: `UiLabelsProvider` rendered once at the root is the install-once form, and a locale switch is a state change that renders it with other labels.

Both take a **partial** set and override only the keys you give; everything else keeps its default. A key given as `undefined` keeps its default too.

:::caution[A nested provider does not chain]
A second provider deeper in the tree, below `createUiLabels` or below another provider, merges against the **defaults**, not against its parent's overrides, so it drops whatever an outer provider had set for keys it does not restate. That is deliberate: a provider states the complete wording for its subtree. If you nest them, restate everything the inner subtree needs.
:::

## Each family brings its own defaults

Every component family reads only its own labels, and its English defaults are a constant of their own in `@noix-dev/brix-core`: `TOAST_LABELS`, `DATA_TABLE_LABELS`, `COPY_LABELS` and so on, one per family. The provider carries only the keys you give. A component lays them over its own family's defaults where it reads them.

So a bundle carries the English defaults only of the families the application draws. There is nothing to configure for this: an application that provides no catalogue at all gets it as it is.

## A language per family

The German, English and Polish catalogues come in two forms. The whole catalogue, `@noix-dev/brix-core/catalogues/de.json`, holds every key. Beside it there is one slice per family, `@noix-dev/brix-core/catalogues/<lang>/<family>.json`, for `de`, `en` and `pl`. A slice is named after its family in lowercase with dashes: `toast`, `data-table`, `date-picker`, `description-list`.

To ship only the words you draw, import the slice of each family you use and spread them into the provider.

**Vue:**

```ts
import { createUiLabels } from '@noix-dev/brix-vue';
import dataTable from '@noix-dev/brix-core/catalogues/de/data-table.json';
import toast from '@noix-dev/brix-core/catalogues/de/toast.json';

app.use(createUiLabels({ ...dataTable, ...toast }));
```

**React:**

```tsx
import { UiLabelsProvider } from '@noix-dev/brix-react';
import dataTable from '@noix-dev/brix-core/catalogues/de/data-table.json';
import toast from '@noix-dev/brix-core/catalogues/de/toast.json';

<UiLabelsProvider labels={{ ...dataTable, ...toast }}>
  <App />
</UiLabelsProvider>;
```

A slice holds every key its family reads, a word it shares with other families included. The shared key `cancel`, for example, is in the slice of each family that reads it. So the order of the spread does not matter.

A component reads only its own family's words, also when another family draws it for you. The description list draws the copy family's button for a value with `copy`: the button's name comes from the description list, but the "Copied" it shows afterwards is the copy family's. Load the slice of every family on the page, including one drawn inside another:

```ts
import copy from '@noix-dev/brix-core/catalogues/de/copy.json';
import descriptionList from '@noix-dev/brix-core/catalogues/de/description-list.json';

app.use(createUiLabels({ ...descriptionList, ...copy }));
```

A family whose slice is missing draws its English default.

These families draw other families inside them. Load the listed slices together with the family's own. Each row already includes what the drawn families draw in turn, and a family that draws no other family's words is not listed.

| Family                           | Also load the slices of                           |
| -------------------------------- | ------------------------------------------------- |
| `address-field`                  | `dialog`, `form-field`                            |
| `autofill` (no words of its own) | `dialog`                                          |
| `calendar-view`                  | `date-picker`, `empty-state`                      |
| `chart`                          | `empty-state`                                     |
| `comments`                       | `dialog`, `form-field`, `rich-editor`, `textarea` |
| `context-menu`                   | `row-actions`                                     |
| `cron-field`                     | `chip`, `dialog`, `form-field`, `select`          |
| `data-table`                     | `row-actions`, `table`                            |
| `date-range-picker`              | `date-picker`                                     |
| `date-time-picker`               | `date-picker`                                     |
| `description-list`               | `copy`                                            |
| `diff-view`                      | `callout`                                         |
| `filter-bar`                     | `chip`                                            |
| `image-crop-dialog`              | `dialog`                                          |
| `image-upload`                   | `dialog`, `file-upload`, `image-crop-dialog`      |
| `json-viewer`                    | `copy`                                            |
| `log-viewer`                     | `chip`, `copy`                                    |
| `morph-select`                   | `combobox`                                        |
| `multi-select`                   | `chip`                                            |
| `nav`                            | `dialog`                                          |
| `pagination`                     | `confirm-dialog`                                  |
| `rich-editor`                    | `dialog`, `form-field`                            |
| `session`                        | `dialog`                                          |
| `tag-input`                      | `chip`                                            |
| `time-zone-select`               | `search-select`                                   |
| `timeline`                       | `empty-state`                                     |

`confirm-dialog` and `dialog` need not be loaded for each other. The confirm dialog a dialog opens before discarding changes takes all its words from the dialog's slice, and a confirm dialog draws no close button and no discard question of its own.

A slice is generated from the whole catalogue and holds the same wording. To type a partial set of your own for one family, use the type exported beside its constant, such as `Partial<ToastLabels>`.

### When the whole catalogue is simpler

The whole `de.json`, `en.json` and `pl.json` still work, unchanged, and they bring every family's wording into the bundle. That is the simpler choice when the application draws many families, or when you do not want to keep a list of slices in step with the families you use. It is also the readable list of everything there is to translate, and a reasonable base to fork for another language.

The contract has **685 keys** (derived on 2026-12-18), and the three whole catalogues have identical key sets.

A label that carries a count is worded the same for every number, as in `Results: {count}`, because the contract has no plural forms. Keep that form in a catalogue of your own, so that one sentence is right for 1, 2 and 5.

## Reading labels in your own code

Inside a component, `useUiLabels()` returns every label in force: a computed ref in Vue, a plain object in React.

:::caution[`useUiLabels()` brings the whole table]
It merges the overrides over the whole table of English defaults, so calling it in your own code brings that whole table into your bundle, wherever it is called. The components never call it.
:::

When you only need one family's default wording, import that family's constant from `@noix-dev/brix-core` instead, for example `TOAST_LABELS.dismiss`. A constant holds the English defaults only, not what a provider set. To lay your own wording over it, `mergeFamilyLabels(TOAST_LABELS, overrides)` returns exactly that family's keys. Both are in the [functions reference](/brix/reference/functions/).

## Placeholders

Some labels carry placeholders in braces, and `formatLabel` from `@noix-dev/brix-core` fills them:

```ts
import { formatLabel } from '@noix-dev/brix-core';
import pagination from '@noix-dev/brix-core/catalogues/de/pagination.json';

const text = formatLabel(pagination.pagerRange, { from: 1, to: 25, total: 240 });
```

Keep the placeholder names when you translate a key. An unknown name is left in place rather than replaced, so a renamed placeholder shows up literally in the interface.

## What it saves

The effect was measured once, on 2026-12-14, in two small test applications, one Vue and one React, built from the packed packages (packed locally, as a registry install would deliver them), each with a label provider and the toast host. The figures are the gzipped entry chunk, as recorded in the brix decision record for this change (ADR 0035). They were reported on that day and are not re-measured.

| The application                                   | Vue      | React    |
| ------------------------------------------------- | -------- | -------- |
| the toast reads the whole table (`useUiLabels()`) | 50.85 kB | 92.79 kB |
| the toast reads its family's labels               | 42.78 kB | 84.95 kB |
| the same, with the German toast slice provided    | 42.88 kB | 85.04 kB |
| the same, with the whole `de.json` provided       | 54.18 kB | 96.89 kB |

In those applications the toast's German slice cost about 0.1 kB, where the whole `de.json` cost about 11.4 kB in Vue and 11.9 kB in React. Calling `useUiLabels()` cost about 8 kB.

## Why it works across package copies

The labels are held under a key from the **global symbol registry** (`Symbol.for`), not under a module-level `Symbol()` or `createContext()`. Provider and consumer live in different modules, and a dependency tree can resolve two copies of a package: two versions hoisted differently, a linked checkout beside a registry install. A module-level key would give each copy its own, the components would silently fall back to the English defaults, and your wording would disappear with no error anywhere.

Two copies of the same version share one key. A copy from before the per-family labels and a copy from after them do not: they use different keys, and each copy's components draw the English defaults under the other copy's provider.

The Vue and the React package use different keys, on purpose. Labels given with `provideUiLabels` do not reach a React tree; use `UiLabelsProvider` there.

## What the contract does not reach

Three things render text that the catalogue has no say over, and all three have bitten someone.

**Theme names are data, not wording.** The appearance picker lists the theme names your application passes it and derives their display name from the name itself, with the first letter capitalised. The label contract cannot know them, so it is not asked.

**The date fields' month and weekday names follow the language, not the catalogue.** That is their `locale`, else a date defaults provider's `locale`, else the language `createUiLanguage` gives (in React, `<UiLanguageProvider language="…">` around the tree), else `<html lang>`, read once the field has mounted. When none is set the calendar falls back to German — so give the language if your application is not German. See [Server rendering](/brix/guide/server-rendering/#give-the-language).

The two packages use different keys here too: a language given with `createUiLanguage` or `provideUiLanguage` does not reach a React tree. An inner `UiLanguageProvider` names its subtree's language and wins over an outer one, and a component's own `locale` wins over both.

**The date fields' typed format is fixed.** `DD.MM.YYYY` (and `DD.MM.YYYY HH:MM` for the date-and-time field), whatever the language, and the time list beside the calendar is 24-hour in quarter hours.

:::caution[The range field reads fixed words]
`DateRangePicker` shows its text from the `dateRangeFrom` and `dateRangeTo` labels, but reads typing back only with `from` / `ab` and `until` / `bis`. Word those two labels differently and the field displays text that it then rejects when a user types it. Keep them to those words.
:::

## Next steps

- The [component reference](/brix/components/button/): which families render text of their own.
- [Building on brix](/brix/guide/building-on-brix/) — the other things a component expects from its host.

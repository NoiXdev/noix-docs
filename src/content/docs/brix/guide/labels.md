---
title: Wording and labels
description: One label contract behind every string the components render, how to override it, and the three defaults it does not reach.
sidebar:
  order: 4
---

brix components render text of their own: what a table says when it has no rows, what a pager's range reads, what a session warning asks. All of it comes from **one contract**, so an application can supply its own wording — or another language — in one place.

The defaults are English. A German catalogue ships beside them.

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

The source may be reactive, a ref or a getter, so wording can follow a language the user switches at runtime without remounting anything. Inside a component, `useUiLabels()` returns a computed ref of the defaults merged with whatever an ancestor provided.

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

Inside a component, `useUiLabels()` returns the labels in force as a plain object.

React has no application plugin: `UiLabelsProvider` rendered once at the root is the install-once form, and a locale switch is a state change that renders it with other labels.

Both take a **partial** set and override only the keys you give; everything else keeps its default.

:::caution[A nested provider does not chain]
A second provider deeper in the tree, below `createUiLabels` or below another provider, merges against the **defaults**, not against its parent's overrides, so it drops whatever an outer provider had set for keys it does not restate. That is deliberate: a provider states the complete wording for its subtree. If you nest them, restate everything the inner subtree needs.
:::

## The catalogues

The contract has **215 keys** (derived on 2026-12-08), and two complete catalogues ship in `@noix-dev/brix-core` as public API with identical key sets:

```ts
import en from '@noix-dev/brix-core/catalogues/en.json';
import de from '@noix-dev/brix-core/catalogues/de.json';

provideUiLabels(de); // Vue
// <UiLabelsProvider labels={de}> in React
```

`en.json` mirrors the built-in defaults; `de.json` is a German set. Both are part of the package's public interface, not internals, so they are a reasonable base to fork for a third language, and `en.json` is the readable list of everything there is to translate.

## Placeholders

Some labels carry placeholders in braces, and `formatLabel` from `@noix-dev/brix-core` fills them:

```ts
import { formatLabel } from '@noix-dev/brix-core';
import { useUiLabels } from '@noix-dev/brix-vue';

const labels = useUiLabels();
const text = formatLabel(labels.value.pagerRange, { from: 1, to: 25, total: 240 });
```

In React, `useUiLabels()` returns the object itself, so it is `labels.pagerRange`.

Keep the placeholder names when you translate a key. An unknown name is left in place rather than replaced, so a renamed placeholder shows up literally in the interface.

## Why it works across package copies

The labels are held under a key from the **global symbol registry** (`Symbol.for`), not under a module-level `Symbol()` or `createContext()`. Provider and consumer live in different modules, and a dependency tree can resolve two copies of a package: two versions hoisted differently, a linked checkout beside a registry install. A module-level key would give each copy its own, the components would silently fall back to the English defaults, and your wording would disappear with no error anywhere.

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

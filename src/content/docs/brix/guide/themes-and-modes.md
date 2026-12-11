---
title: Themes and modes
description: Roles rather than colours, the three shipped themes, light and dark, accent sets, an accent from one colour, and writing a theme of your own.
sidebar:
  order: 1
---

No brix component names a colour. Every one of them names a **role**, and a theme is the file that says what the roles look like. That one indirection is what makes the themes interchangeable, and it is the part of the system no playground page can teach you.

## A role, and what naming one buys

A role is a CSS custom property that **every theme binds, in both modes**. `--primary`, `--card-foreground`, `--sidebar-border`. A component that says `bg-primary` works under every theme and in both modes without being looked at again, and the contract's 71 roles are the complete list of names a theme must provide.

**What a role guarantees:** that the name resolves to a colour, in every registered theme, in light and in dark. That is what makes a theme swappable at runtime.

**What a role does not guarantee:** that anything is readable on it. A hue that clears WCAG AA against the page background does not necessarily clear it against a 10% wash of itself. Readability is a second and separate promise, made only for the pairings the colour contract declares — see [The colour contract](/brix/guide/the-colour-contract/). A token being in the contract means every theme binds it, never that text on it can be read.

## The 71 roles

| Group             | Count | What is in it                                                                                                 |
| ----------------- | ----- | ------------------------------------------------------------------------------------------------------------- |
| Surfaces and ink  | 14    | the page, cards, popovers, muted and secondary surfaces with their inks, plus the border and field-edge roles |
| Brand ramp        | 8     | one palette's ladder: `--brand` and its lighter, darker, deep, alternate and ink rungs                        |
| Primary and focus | 4     | `--primary`, its foreground, its on-wash ink, and `--ring`                                                    |
| State             | 8     | destructive, warning and success, each with the inks that are gated on it                                     |
| Progress          | 3     | high, mid and low                                                                                             |
| Section accents   | 2     | `--accent-base` and `--accent-tint`, which an accent set rebinds                                              |
| Shape and type    | 3     | `--radius`, `--font-sans`, `--font-heading` — not every role is a colour                                      |
| Chart             | 5     | the five chart colours                                                                                        |
| Series            | 5     | the categorical series palette, gated differently from the rest                                               |
| Sidebar           | 8     | a navigation column's own surface, inks, accent, border and ring                                              |
| Syntax            | 8     | the code editor's eight token colours                                                                         |
| Code surface      | 3     | the code surface, its ink and its selection band                                                              |

Derived from the contract on 2026-12-08. Growing the list is routine; renaming or removing a role is a breaking change, because application code names these tokens directly.

### Three optional roles: info

Three more roles are optional: `--info`, `--info-foreground` and `--info-on-wash`. The contract lists them under `optionalRoles`, each with the role it falls back to:

| Optional role       | Falls back to          |
| ------------------- | ---------------------- |
| `--info`            | `--primary`            |
| `--info-foreground` | `--primary-foreground` |
| `--info-on-wash`    | `--primary-on-wash`    |

Every part that draws the info tone names them with that fallback: a badge, a callout, a status dot, a timeline marker, a calendar bar, a running timer chip, and the rest. A theme that binds none of them draws info in its primary colours. The three shipped themes bind none of them. To give info a colour of its own, see [Give info a colour of its own](#give-info-a-colour-of-its-own).

### Name the role, not the alias

The tokens package also declares Tailwind `@theme inline` aliases — `--color-primary`, `--color-brand-alt-dark` — and those are what make `bg-primary` and `text-brand-alt-dark` compile. **Using the utilities is fine and expected.** But in raw CSS of your own — a gradient stop, a `color-mix()`, a shadow — name the role token:

```css
/* yes */
box-shadow: 0 1px 2px var(--primary);
/* no: the alias is an implementation detail of Tailwind's @theme inline */
box-shadow: 0 1px 2px var(--color-primary);
```

The alias has already moved once inside Tailwind 4.x, and a value leaning on it breaks on an upgrade with nothing to say why. The role token is also what every theme file writes, so the two read alike.

### Do not name a ramp rung for anything carrying text

The brand ramp is one palette's ladder, not a promise. A rung is right where nothing has to be read on it — a tint, a border, a bar. Anything that carries text, or is carried on, takes a role: `--primary`, `--primary-foreground`, `--primary-on-wash`. Bound to a raw rung instead, one badge tone measured 2.93:1 under one of the shipped themes, and a gradient button drew white ink on a mid-brand fill, which no theme promises is readable.

## The three shipped themes

| Theme        | Palette                                                                               |
| ------------ | ------------------------------------------------------------------------------------- |
| `graphite`   | Neutral greys with one blue-grey accent — the reference palette, written to be copied |
| `noix`       | Cyan on cool greys                                                                    |
| `kingfisher` | Deep teal and orange                                                                  |

Each is one CSS file you import, and each binds all 71 roles in both modes.

## Light and dark

Dark is a **mode of every theme**, not a theme of its own. The theme is `data-brix-theme` on the root element and the mode is the `dark` class, on the same element:

```html
<html data-brix-theme="kingfisher" class="dark"></html>
```

Inside a theme file, the dark block is written under **two** selectors:

```css
.dark [data-brix-theme='kingfisher'],
[data-brix-theme='kingfisher'].dark {
}
```

Both are needed. The mode class and `data-brix-theme` normally land on the same element, so a descendant-only rule would never match it; a preview that puts a theme on a subtree under a dark page needs the descendant form. If you write a theme, write both.

## Accent sets

A theme may offer **accent sets**: a section of the application rebinds the primary hue by carrying `data-brix-accent` on a wrapper, and everything drawn in that hue follows.

```html
<main data-brix-accent="indigo">…</main>
```

Which sets exist is a theme's business. Of the three shipped themes, only `kingfisher` offers any — `teal`, `amber` and `indigo`; `graphite` and `noix` ship none, so a `data-brix-accent` wrapper has no effect under them. A component needs to know nothing about this: because it named `--primary` rather than a colour, it picks the section's hue up for free where there is one.

## An accent from one colour

When the colour is only known at run time, for example one a person picks, `@noix-dev/brix-tokens/accent` derives the accent from it, with five functions: `applyAccent`, `clearAccent`, `accentCss`, `accentRoles` and `accentGrounds`. `accentGrounds` gives the grounds of a shipped theme; the other four are below.

`applyAccent` puts the accent on an element, in both modes. It writes one attribute on the element and one stylesheet on the element's root, never inline styles. It returns a report for each mode. Call `clearAccent` when the element goes away.

```ts
import { applyAccent, clearAccent } from '@noix-dev/brix-tokens/accent';

const reports = applyAccent(section, '#3d6b8e'); // { light, dark }
clearAccent(section);
```

`accentCss` returns the same stylesheet as text, for one selector of your own. It takes one selector, not a list, and refuses one that would break the text, such as an unclosed bracket or a comment.

```ts
import { accentCss, accentGrounds } from '@noix-dev/brix-tokens/accent';

const css = accentCss('#3d6b8e', { selector: '.workshop-section', grounds: accentGrounds('graphite')! });
```

`accentRoles` returns the roles and the report for one mode, and writes nothing.

```ts
import { accentGrounds, accentRoles } from '@noix-dev/brix-tokens/accent';

const { roles, report } = accentRoles('#3d6b8e', { mode: 'light', ...accentGrounds('graphite')!.light });
```

Twelve roles are derived: `--primary`, `--primary-foreground`, `--primary-on-wash`, `--ring`, `--sidebar-primary`, `--sidebar-primary-foreground`, `--accent-base`, `--accent-tint`, `--brand`, `--brand-light`, `--brand-dark` and `--brand-deep`.

**The colour itself is never changed.** It is `--primary` in both modes. The on-wash ink and the ring are the colour made lighter or darker, with its hue, until the ink reads 4.5:1 on a 10% wash and the ring 3:1 against the page and a card. Both also have to clear every enforced pairing that draws them on a ground the theme gives, such as the active navigation row. A colour that still fails somewhere is applied as given. Nothing throws. The report says where it fails: each derived role's readings, and every contract pairing that reads a derived role, with its ratio, its floor, whether it is enforced and whether it passes. `report.ok` is false when a reading or an enforced pairing fails.

**One colour serves both modes.** The colour is never moved, so a colour dark enough for light fails in dark wherever the colour itself is drawn: `--primary` as a link's ink or a bar, and `--accent-base` and an unbound `--info`, which are the colour too. `#3d6b8e` fails 12 enforced pairings in `graphite` dark and 6 in `kingfisher` and `noix` dark, all of that kind. The moved ink and ring fail none. You decide what to do: pass a lighter colour for dark, for example on an element of its own, or accept the report.

**Apply it again when the theme changes.** The stylesheet is derived from the theme when `applyAccent` runs. Both modes are in it, so a mode switch needs nothing. After a switch of the theme on or above the element, the ink, the ring and the tint are still the old theme's until you call `applyAccent` again.

These keep the theme's colour: the info roles when the theme binds them (an unbound info follows the accent), `--chart-*`, `--progress-high`, `--code-selection`, `--brand-alt`, `--brand-alt-light`, `--brand-alt-dark`, `--brand-ink` and `--sidebar-ring`. A theme whose `--sidebar-primary` is not its primary changes there. In `kingfisher` it is a grey in light and a blue in dark, and becomes the colour.

- **A runtime accent wins over an accent set** on the same element. The two are not meant to be combined.
- **A theme of your own needs `grounds`.** `applyAccent` knows the three shipped themes. For another theme pass `{ grounds: { light, dark } }`, each with `background`, `card` and `popover`. Without them it throws and writes nothing.
- **Inside a shadow root** the stylesheet is adopted by that root. Its dark rules see only what is inside the root, so put the `dark` class on an element inside it.
- **On a server nothing happens.** `applyAccent` returns `undefined` and `clearAccent` does nothing. `accentRoles` and `accentCss` work anywhere.

These functions are not in the [functions reference](/brix/reference/functions/), which covers core and the component packages.

## How an application picks and persists a theme

`@noix-dev/brix-core` writes the four appearance choices to the document root and remembers each in `localStorage`. [Installation](/brix/getting-started/installation/#apply-the-remembered-appearance) covers the one call you make at startup; these are the calls behind it.

| Call                                                                   | What it changes                                     |
| ---------------------------------------------------------------------- | --------------------------------------------------- |
| `applyThemeName(name, key)`                                            | the theme — writes `data-brix-theme`                |
| `applyTheme(preference, key)`                                          | the colour mode — `'light'`, `'dark'` or `'system'` |
| `applyTableDensity(density, key)`                                      | the table density axis                              |
| `applyPageDensity(density, key)`                                       | the page density axis                               |
| `initThemeName` / `initTheme` / `initTableDensity` / `initPageDensity` | apply what is stored, for one axis each             |
| `initAppearance(prefix, fallback, known)`                              | all four at once, from one key prefix               |

:::caution[The two theme calls read backwards]
`applyTheme` and `initTheme` are the **colour mode**. `applyThemeName` and `initThemeName` are the **theme**. The names are inherited and they are easy to swap by accident — read the storage key, not the function name. Point `initThemeName` at the mode key and the page gets `data-brix-theme="dark"`, an attribute no theme stylesheet matches, which unbinds all 71 roles at once.
:::

With `'system'` as the mode, the module holds one subscription to the OS colour scheme and flips the `dark` class when it changes.

### Following the change on screen

Anything that displays the current appearance — a picker, a preview — can follow it with `subscribeAppearance(listener)`, which returns its own unsubscribe. The listener runs after the change has been applied and persisted, so it can simply read the current state back.

Two limits are worth knowing. A change made in **another browser tab** is not reported: there is no cross-tab propagation at all. And neither is an application writing `data-brix-theme` or the `dark` class onto the document **itself** instead of calling these functions — if you want listeners to hear about it, go through the `apply*` calls.

If you would rather not build a picker, the [`AppearancePicker`](/brix/components/appearance-picker/) family is one, in Vue and React: it changes all four axes, applies and persists each pick on the spot, and has no model to wire up.

## Writing a theme of your own

A theme is one CSS file that binds the contract for one palette, in both modes, under a `data-brix-theme` selector. Import it in the same CSS file as the other three lines, and set the name on the root element:

```css
[data-brix-theme='harbor'] {
  --background: #ffffff;
  --foreground: #1a1f24;
  --brand: #1f6f8b;
  --primary: var(--brand);
  /* …every role in the contract… */
}

.dark [data-brix-theme='harbor'],
[data-brix-theme='harbor'].dark {
  --background: #12161a;
  --foreground: #e8edf1;
  --brand: #4fb0cf;
  /* …and the same roles again… */
}
```

**Every role must be bound in both modes.** A role bound only in the light block does not fall back to anything sensible: it keeps its **light** value in dark mode, because the light selector matches that element too, and a declaration on the element beats anything that could be inherited, whatever the specificity. The result is one light colour on a dark ground — a white card in the middle of a dark page, or ink nobody can read — with everything around it correct.

There is a second trap of the same kind. A token that points at another token, such as `--primary-on-wash: var(--primary)`, is **substituted on the element that declares it**. Rebinding `--primary` further down the tree does not change it. So any token that points at another has to be restated in every block that rebinds what it points at — which is why each accent set repeats its whole token list, in both modes, even where a value is simply its own.

### Give info a colour of its own

Bind all three optional roles, in both modes:

```css
[data-brix-theme='harbor'] {
  /* …every role… */
  --info: #5b21b6;
  --info-foreground: #ffffff;
  --info-on-wash: #4c1d95;
}

.dark [data-brix-theme='harbor'],
[data-brix-theme='harbor'].dark {
  /* …every role… */
  --info: #818cf8;
  --info-foreground: #0b1220;
  --info-on-wash: #a5b4fc;
}
```

**It is all three or none.** A theme that binds one and leaves another out, in either mode, fails the check below. A part would draw the bound one beside the fallback of the other, and a role left out of the dark block keeps its light value there.

**Info is held apart from success.** Once a theme binds the info roles, the check requires info and success to be at least 0.09 apart in perceived colour (ΔEok). It measures this in normal vision and under three simulated colour-vision deficiencies: deuteranopia, protanopia and tritanopia. An ordinary blue beside a green success can fail it under tritanopia: `#1d4ed8`, `#2563eb` and `#4338ca` read 0.054 to 0.085 beside the shipped themes' green. The colours above lean to violet for that reason, and read 0.13 or more beside each shipped theme's success.

In raw CSS of your own, write the fallback too: `var(--info, var(--primary))`.

**Inside an accent section**, an unbound info follows the section's colour. A bound info keeps the theme's own colour there, because the accent sets do not restate it. To have info follow the sections, leave the three roles unbound. Do not bind `--info: var(--primary)`: that value is resolved on the theme element and stops following the sections.

**If your theme already uses one of the names**, it now takes effect. A theme that sets `--info` gives its colour to every info-tone component, and the check fails until the theme binds all three roles in both modes. A `--info` set outside the theme selector, on `:root` for example, is drawn but not checked. A `--color-info` in your own `@theme` collides with the one brix declares.

### Check your theme

`@noix-dev/brix-tokens` exports the contract and the check that holds the shipped themes to it:

- `@noix-dev/brix-tokens/contract.json`: the roles, and every pairing the contract measures.
- `@noix-dev/brix-tokens/themes/registry.json`: the themes that ship, by name.
- `@noix-dev/brix-tokens/theme-check`: `checkTheme(css, { theme })` and `formatThemeReport(report)`.

`checkTheme` takes your stylesheet's text and the theme's name. It looks for the light selector and both dark selectors, and measures every entry of the contract in both modes. It returns a report and does not throw on your stylesheet. A value it cannot read is in the report with the reason. So is a role whose `var()` names a property the rule does not declare, refers back to itself, or carries a fallback. Each of these makes `report.ok` false. So does a theme that binds some of the optional info roles but not all three in both modes (`report.partialOptionalRoles` lists them), and a theme that binds them with an info colour too close to its success colour.

There is no command to run: the check ships as TypeScript source, and Node does not run TypeScript from `node_modules`. Call it from the test runner you already have. With Vitest:

```ts
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { checkTheme, formatThemeReport } from '@noix-dev/brix-tokens/theme-check';

it('binds the brix contract, readably, in both modes', () => {
  const css = readFileSync('src/themes/harbor.css', 'utf8');
  const report = checkTheme(css, { theme: 'harbor' });
  expect(report.ok, formatThemeReport(report)).toBe(true);
});
```

Vitest needs no setting for this. If your own `tsc` type-checks the test, use `"moduleResolution": "bundler"`. Under `node16`, `nodenext` or `node10` the compiler rejects the package's source.

What the check does **not** cover:

- **Accent sets** are not walked. A theme that ships them has to look at each one in both modes.
- **The recorded ranges** are not applied. They describe the shipped palettes, so your theme gets their figures in the report, never a failure. One entry is the exception: the distance between info and success is enforced for a theme that binds the info roles.
- **Pairings the contract does not list.** Passing means the contract's pairings are readable, not that your theme is accessible.

Still look at every screen in both modes before you believe a theme. **Copy `graphite`**, the reference palette written to be copied, and change values rather than starting from a blank file.

## Next steps

- [The colour contract](/brix/guide/the-colour-contract/) — what is measured, and what you may rely on.
- [Density](/brix/guide/density/) — the other two axes, which are not part of a theme.
- [Building on brix](/brix/guide/building-on-brix/) — every colour from a role, and the other rules.

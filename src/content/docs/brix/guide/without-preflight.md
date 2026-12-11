---
title: In a shadow root and without Preflight
description: How to use brix inside a shadow root with a wrapper element, and how to use its utilities in a page you do not own, without Tailwind's Preflight.
sidebar:
  order: 6
---

The usual entry, `@import '@noix-dev/brix-tokens'`, imports all of Tailwind, and Tailwind's entry carries Preflight, a reset written on `html`, `h1`, `button` and the other elements. brix adds two page rules of its own: an edge and outline colour on every element, and the ground, ink and font of `body`. That is right for an application that owns its page. For a widget drawn somewhere else there are two recipes:

| Recipe | For | What it imports |
| --- | --- | --- |
| **Inside a shadow root** | a widget with its own brix components | the usual entry, Preflight included, with `@noix-dev/brix-tokens/shadow.css` beside it |
| **In a page you do not own, without Preflight** | brix utilities and tokens in someone else's page | `@noix-dev/brix-tokens/wiring.css`: the role utilities, the variants, the density and control-size rules and the dark variant, without Tailwind's entry and without the page rules. It styles no page |

## Inside a shadow root

One CSS file, adopted by the shadow root:

```css
/* element.css, adopted by the shadow root */
@import '@noix-dev/brix-tokens/shadow.css';
@import '@noix-dev/brix-tokens';
@import '@noix-dev/brix-tokens/themes/graphite.css';
@import '@noix-dev/brix-vue/styles.css';
```

What each line is for:

- **`shadow.css`** is for a shadow root only. Tailwind registers its own custom properties with `@property`, and a utility relies on their starting values: a ring or a shadow combines several of them into one `box-shadow`. A registration inside a shadow root is ignored, so without this file a ring or a shadow draws wrong. The file gives every one of those properties its starting value, in the lowest layer, under every utility. It states no layer order; the usual entry does. Imported first or last, the entry compiles to the same order, and this page imports it first.
- **The usual entry** brings Tailwind with Preflight. Inside a shadow root Preflight resets the root's own elements and nothing of your page, because a shadow root's selectors only match its own tree. It reaches outside in one place: its `html, :host` rule gives the host element a line height and a font. The components need Preflight. Without it, measured in Chromium, a dialog's close button keeps the browser's grey fill and padding, a select's trigger keeps black text on a dark ground, and a dialog's title keeps its heading margin. The entry's edge colour rule reaches every element in the root; its `body` rule matches nothing there.
- **The theme** binds the roles.
- **The component stylesheet** tells Tailwind where the components are, so their classes compile. All four lines go in **one CSS file**, as in the usual entry.

### The wrapper

A theme is a set of selectors on an element, `[data-brix-theme='graphite']` and its dark forms. A stylesheet inside a shadow root can reach the host element only through `:host`, and no brix theme is written that way. So **one element inside the root carries the appearance**:

- `data-brix-theme`, the theme's name;
- the `dark` class, for dark mode;
- `data-brix-table-density`, `data-brix-page-density`, `data-brix-control-size` and `data-brix-content-width`, if you use them.

It also takes its ground, ink and font from three utilities, `bg-background text-foreground font-sans`, because the page rule that does this for `body` has no `body` to match inside the root.

```js
const root = host.attachShadow({ mode: 'open' });
const sheet = new CSSStyleSheet();
sheet.replaceSync(css); // the compiled element.css
root.adoptedStyleSheets = [sheet];

const wrapper = document.createElement('div');
wrapper.setAttribute('data-brix-theme', 'graphite');
wrapper.className = 'bg-background text-foreground font-sans';
```

The appearance functions in `@noix-dev/brix-core` write to the document's root element, and a stylesheet inside the shadow root does not see that element. **Your widget writes its wrapper's attributes itself.** The usual rules still hold there: `normal` density writes no attribute, and dark is the `dark` class.

### Overlays

A dialog, a menu or a select list is drawn at the end of the document's `body` by default. That is outside the shadow root, where its stylesheet does not reach. Give the overlays a portal target that is **an element inside the wrapper**, not a selector string: a selector is looked up in the document and does not find an element inside a shadow root. Or give `null` to draw each overlay where it is declared:

```js
const target = document.createElement('div');
const mount = document.createElement('div');
wrapper.append(target, mount);
root.append(wrapper);

createApp(App).use(createPortalTarget(target)).mount(mount);
```

In React the same target is given with `<PortalTargetProvider target={target}>`. That has not been checked inside a shadow root. With `null`, every ancestor with `overflow: hidden` clips the overlay. The [dialog](/brix/components/dialog/) and the other overlay pages say how each one takes a target.

### Fonts

A theme names a font family, and **the host document loads it**. `fonts.css` is a single `@import url(…)`, and a stylesheet built with `replaceSync` drops `@import` rules, so inside the shadow root's file it loads nothing. Import `fonts.css`, or your own `@font-face` rules, in the host page's stylesheet. This has not been checked in a browser: the checks used the graphite theme, which names the system's fonts.

## In a page you do not own, without Preflight

This recipe is for brix utilities and tokens in someone else's page. Write the layer statement yourself, because only Tailwind's full entry declares it. Then import Tailwind's theme and utilities in their layers, then the wiring, a theme and the component stylesheet:

```css
@layer theme, base, components, utilities;
@import 'tailwindcss/theme' layer(theme);
@import 'tailwindcss/utilities' layer(utilities);
@import '@noix-dev/brix-tokens/wiring.css';
@import '@noix-dev/brix-tokens/themes/graphite.css';
@import '@noix-dev/brix-vue/styles.css';
```

All of these go in **one CSS file**: the wiring and the component stylesheet only work inside the Tailwind entry they are imported into.

- **Where the appearance goes.** Put `data-brix-theme`, and the `dark` class for dark mode, on the element your widget draws into or on any of its ancestors. The `dark` variant matches anything inside an element with the `dark` class, so a `dark` class the host page puts on one of your ancestors turns your widget dark too.
- **The edge colour.** The page gets no `--border` edge colour on every element. That rule is yours to write, scoped to your widget.
- **The components.** They need Preflight, so they are not promised to look right here. Measured without it, in a shadow root and not on a page like this one: a dialog's close button kept the browser's grey fill and padding, a select's trigger the browser's black text, and a dialog's title its heading margin. This recipe has not been looked at with a component.
- You do not need `shadow.css` here: in a document, Tailwind's own registrations work.

## What is not promised

- **The stylesheets' size.** It is measured and not held to a limit. In the release check the shadow root's stylesheet compiles to 181,941 bytes, 26,514 with gzip, and the page recipe's to 173,958 bytes, 25,123 with gzip. Every component's classes are in them, whichever ones a widget draws.
- **Browsers other than Chromium.** The shadow root was checked by hand in Chromium: the host page kept its own headings and buttons, the wrapper followed light and dark, a dialog and a select opened inside the root, styled, with their focus ring and shadow, and with Preflight inside the root a dialog's close button, a select's trigger and a dialog's title lost the browser's own styles and took the wrapper's font.
- **The React package inside a shadow root.** It has not been checked.
- **A closed shadow root, a host page that runs its own Tailwind, and two widgets on one page.** None has been checked.
- **Accent sets, density and control size on the wrapper.** None has been checked.
- **A modal dialog leaves the host page alone.** It does not: while it is open it turns off pointer events and scrolling on the host page's `body` and hides the page's other content from assistive technology.

## Next steps

- [Building on brix](/brix/guide/building-on-brix/): the rules that hold for every application.
- [Themes and modes](/brix/guide/themes-and-modes/): the themes, dark mode and accent sets the wrapper carries.

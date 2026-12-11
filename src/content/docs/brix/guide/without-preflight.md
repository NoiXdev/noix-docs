---
title: Without Preflight and in a shadow root
description: How to use the brix stylesheet in a page you do not own, without Tailwind's Preflight, and inside a shadow root with a wrapper element.
sidebar:
  order: 6
---

The usual entry, `@import '@noix-dev/brix-tokens'`, imports all of Tailwind, and Tailwind's entry carries Preflight, a page reset written on `html`, `h1`, `button` and the other elements. brix adds two page rules of its own: an edge and outline colour on every element, and the ground, ink and font of `body`. That is right for an application that owns its page. A widget drawn into someone else's page cannot take any of it, because it restyles that page.

Two exports leave all of that out:

| Export                                  | What it is                                                                                         |
| --------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `@noix-dev/brix-tokens/wiring.css`      | the role utilities, the variants, the density and touch-size rules and the dark variant, without Tailwind's entry and without the page rules. It styles no page |
| `@noix-dev/brix-tokens/shadow.css`      | what a shadow root needs that a document already has. For a shadow root only                       |

## A page without Preflight

Without a shadow root, write the layer statement yourself, because only Tailwind's full entry declares it. Then import Tailwind's theme and utilities in their layers, then the wiring, a theme and the component stylesheet:

```css
@layer theme, base, components, utilities;
@import 'tailwindcss/theme' layer(theme);
@import 'tailwindcss/utilities' layer(utilities);
@import '@noix-dev/brix-tokens/wiring.css';
@import '@noix-dev/brix-tokens/themes/graphite.css';
@import '@noix-dev/brix-vue/styles.css';
```

All of these go in **one CSS file**, as in the usual entry: the wiring and the component stylesheet only work inside the Tailwind entry they are imported into.

You do not need `shadow.css` here. What you do not get is the `--border` edge colour on every element. If you want it, write that rule yourself.

## Inside a shadow root

The entry is the same, with `shadow.css` first and **no layer statement of your own**:

```css
/* element.css, adopted by the shadow root */
@import '@noix-dev/brix-tokens/shadow.css';
@import 'tailwindcss/theme' layer(theme);
@import 'tailwindcss/utilities' layer(utilities);
@import '@noix-dev/brix-tokens/wiring.css';
@import '@noix-dev/brix-tokens/themes/graphite.css';
@import '@noix-dev/brix-vue/styles.css';
```

What each line is for:

- **`shadow.css`** states the layer order, `properties, theme, base, components, utilities`, so it comes first. Tailwind registers its own custom properties with `@property`, and a utility relies on their starting values: a ring or a shadow combines several of them into one `box-shadow`. A registration inside a shadow root is ignored, so without this file a ring or a shadow draws wrong. The file gives every one of those properties its starting value, and gives every element in the root the `--border` edge colour. All of it sits in layers, under every utility.
- **The two Tailwind lines** are Tailwind's theme and utilities, without Preflight.
- **The wiring** turns the roles into utilities such as `bg-primary`.
- **The theme** binds the roles.
- **The component stylesheet** tells Tailwind where the components are, so their classes compile.

:::caution[`shadow.css` goes first]
Imported anywhere else, it no longer sets the order, and Tailwind's lines do. Measured with `shadow.css` at the end of the entry, the layers read `properties, theme, utilities, base, components`. The base layer then comes after the utilities, so its edge colour wins over every `border-*` class you write.
:::

`shadow.css` needs no build step, so a shadow root can also adopt it on its own.

## The wrapper

A theme is a set of selectors on an element, `[data-brix-theme='graphite']` and its dark forms. A stylesheet inside a shadow root can reach the host element only through `:host`, and no brix theme is written that way. So **one element inside the root carries the appearance**:

- `data-brix-theme`, the theme's name;
- the `dark` class, for dark mode;
- `data-brix-table-density`, `data-brix-page-density`, `data-brix-control-size` and `data-brix-content-width`, if you use them.

It also takes its ground, ink and font from three utilities, `bg-background text-foreground font-sans`, because the page rule that does this for `body` is not in the wiring.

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

## Overlays

A dialog, a menu or a select list is drawn at the end of the document's `body` by default. That is outside the shadow root, where its stylesheet does not reach. Give the overlays a **portal target inside the wrapper**, or `null` to draw each one where it is declared:

```js
const target = document.createElement('div');
const mount = document.createElement('div');
wrapper.append(target, mount);
root.append(wrapper);

createApp(App).use(createPortalTarget(target)).mount(mount);
```

In React the same target is given with `<PortalTargetProvider target={target}>`. With `null`, every ancestor with `overflow: hidden` clips the overlay. The [dialog](/brix/components/dialog/) and the other overlay pages say how each one takes a target.

## What is not promised

- **The stylesheet's size.** It is measured and not held to a limit. The release check's widget compiles to 178,402 bytes, 25,555 with gzip, and every component's classes are in it, whichever ones a widget draws.
- **Browsers other than Chromium.** The shadow root was checked once by hand in Chromium: the host page kept its own headings and buttons, the wrapper followed light and dark, and a dialog and a select opened inside the root, styled, with their focus ring and shadow.
- **The React package inside a shadow root.** It has not been checked.
- **A modal dialog leaves the host page alone.** It does not: while it is open it turns off pointer events and scrolling on the host page's `body` and hides the page's other content from assistive technology.

## Next steps

- [Building on brix](/brix/guide/building-on-brix/): the rules that hold for every application.
- [Themes and modes](/brix/guide/themes-and-modes/): the themes, dark mode and accent sets the wrapper carries.

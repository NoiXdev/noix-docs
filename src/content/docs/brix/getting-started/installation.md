---
title: Installation
description: Install the packages, wire up the one stylesheet, pick a theme, and apply the appearance before first paint.
sidebar:
  order: 2
---

Three things have to be in place before a brix component renders correctly: the packages, **one** stylesheet with three imports in it, and a theme on the root element. Each of them fails quietly when it is wrong, so this page is worth reading through rather than skimming.

## Install

```bash
pnpm add @noix-dev/brix-tokens @noix-dev/brix-core @noix-dev/brix-vue
```

Install only what you need — the tokens package works without the other two.

Tailwind CSS 4 is a peer dependency of the tokens package and Vue 3.5 a peer dependency of the components; install both in your application as usual. TypeScript 5.8 or newer is also a peer dependency of the components, because brix ships TypeScript rather than compiled JavaScript.

## The stylesheet

Your stylesheet needs three lines, and **all three must be in the same CSS file**:

```css
/* src/app.css — one file, imported once from your entry point */
@import '@noix-dev/brix-tokens';
@import '@noix-dev/brix-tokens/themes/kingfisher.css';
@import '@noix-dev/brix-vue/styles.css';
```

The first line brings the role contract, the density rules and Tailwind itself — the tokens package imports Tailwind for you, so you do not write `@import 'tailwindcss'` as well. The second picks a theme. The third is needed only if you use the components.

If your application already has a Tailwind entry stylesheet, put these three lines at the top of it **in place of** your own `@import 'tailwindcss'`. Keeping both is not an error, only waste: Tailwind does not deduplicate the two, so the preflight and the layer declaration are emitted twice — measured at 4,170 bytes more for not one new selector.

### Why the third line exists, and why it must share a file

Tailwind 4 scans the tree of the application it runs in and stops there. It never reaches `node_modules`, so a class that only a brix component uses would never compile into your stylesheet. The third line is the component package telling Tailwind where its components are.

It can only tell **the Tailwind compilation it is imported into**, and `@noix-dev/brix-vue/styles.css` deliberately carries no `@import 'tailwindcss'` of its own. Import the three files separately from your JavaScript entry point and each becomes its own compilation: the tokens and the theme still load, the page still has colours, and every component class is silently dropped. Measured in a real application, that is 16 kB of component CSS gone with a green build and nothing in the output to say so. It looks exactly like components that shipped unstyled.

:::caution
Leave out the third line, or put it in a file of its own, and the components come up part-styled with **no error anywhere**. If a brix component looks structurally right but unpainted, this is almost always why.
:::

## Pick a theme

No theme is imported for you. The contract says which roles exist; a theme says what they look like, and picking one is a decision your application makes. Three ship with the package:

| Theme        | What it looks like                                                                                                             |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| `graphite`   | Neutral greys with one blue-grey accent. The reference palette, written to be copied — start here if you are writing your own. |
| `noix`       | Cyan on cool greys.                                                                                                            |
| `kingfisher` | Deep teal and orange.                                                                                                          |

Import the one you want, as the second line above, then name it on the root element. Dark mode is a mode of every theme and is switched with the `dark` class, on the same element:

```html
<html data-brix-theme="kingfisher" class="dark"></html>
```

You can import more than one theme's stylesheet and switch `data-brix-theme` between them at runtime; that is what makes them interchangeable. See [Themes and modes](/brix/guide/themes-and-modes/) for what a theme is made of, and for writing one of your own.

## Apply the appearance before first paint

A theme's roles exist only under `[data-brix-theme='<name>']`. A page that has not set the attribute has **no tokens bound at all**, and every utility built on them resolves to nothing — so this is not optional polish, it is the difference between a styled page and a blank one.

`@noix-dev/brix-core` does it in one call. Run it before the application mounts, so the first paint already carries what the visitor last chose instead of flipping to it a frame later:

```ts
// src/main.ts
import { initAppearance } from '@noix-dev/brix-core';
import { createApp } from 'vue';
import App from './App.vue';
import './app.css';

// The storage prefix, the theme to fall back to, and the themes you import a stylesheet for.
initAppearance('myapp', 'kingfisher', ['kingfisher', 'graphite', 'noix']);

createApp(App).mount('#app');
```

That reads four `localStorage` keys under the prefix you pass and applies all four choices to the document root:

| Key                     | What it holds               |
| ----------------------- | --------------------------- |
| `<prefix>.theme`        | the theme's **name**        |
| `<prefix>.mode`         | `light`, `dark` or `system` |
| `<prefix>.tableDensity` | the table density axis      |
| `<prefix>.pageDensity`  | the page density axis       |

**Pass the third argument.** It is the list of theme names your application actually imports a stylesheet for. Without it, any stored string is written onto the document — and storage goes stale on its own, so this is not a hypothetical: rename or retire a theme and the old name stays behind in every browser that had chosen it. A name no stylesheet defines unbinds all 71 roles at once, which is a blank page with nothing on the console. With the list, an unknown name falls back to the theme you named.

There is deliberately no console warning when a name is rejected. A package shipped as source cannot reliably tell a development build from a production one, and a warning that fires in production is worse than the fallback it announces. The fallback *is* the message: the page comes up on a theme that exists.

An application that offers no appearance choices at all can skip `initAppearance` and simply write `data-brix-theme` on its `<html>` element in the markup.

## Fonts

A theme names a font family in `--font-sans`; delivering it stays your application's choice. For the shortcut, add a fourth import:

```css
@import '@noix-dev/brix-tokens/fonts.css';
```

That fetches the family the shipped themes name. The main stylesheet never reaches the network on its own.

## Next steps

- [Import components](/brix/getting-started/importing-components/) — the main entry point, and the eight families behind their own door.
- [Themes and modes](/brix/guide/themes-and-modes/) — roles, the two dark selectors, accent sets, and how to write a theme.
- [Density](/brix/guide/density/) — the two axes and the surfaces each one reaches.

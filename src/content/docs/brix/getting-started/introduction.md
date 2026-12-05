---
title: Introduction
description: What brix is, who it is for, and why the playground — not this documentation — is the component reference.
sidebar:
  order: 1
---

brix is a design system for [Vue 3](https://vuejs.org/) and [Tailwind CSS 4](https://tailwindcss.com/) applications. You install it as three packages, import one stylesheet, pick a theme, and build screens on the same tokens everywhere.

It is not an application. There is nothing to deploy and nobody to administer: brix is a dependency of the application you are building, and everyone who uses it is a developer.

## The playground is the component reference

**[brix.noix.dev](https://brix.noix.dev) is the live reference.** It has one page per component family, showing every component in every theme, in light and dark mode, and at every density — beside the facts about that family: where its code sits, how big it is, which libraries it pulls in, and a contrast reading taken in the browser you are looking at it in.

Go there to find out what a component looks like, what props and slots it takes, and how it behaves. The families declared 362 props between them when this page was written, and that number moves with every release; a list of them written out here would be a dead copy of a living site, wrong within a release.

**This documentation is the other half: everything the playground cannot show.** How to install brix and what a consuming application has to set up before anything renders. What a theme is and what a role promises. What the colour contract measures, and what you may rely on. What density does and to which surfaces. And the handful of rules you have to follow when you build on it, because breaking one of them fails quietly.

## The three packages

| Package                 | What it is                                                                                                         |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `@noix-dev/brix-tokens` | CSS only: the role contract, the three themes, light and dark, the density rules and the Tailwind wiring           |
| `@noix-dev/brix-core`   | Framework-free TypeScript: applies a theme, a colour mode and the two density axes, and defines the label contract |
| `@noix-dev/brix-vue`    | The Vue 3 components, built on the roles                                                                           |

Install only what you need. The tokens package works on its own, which is the case for an application that wants brix's colours and density but writes its own components.

## What ships today

|                        |                                                   |
| ---------------------- | ------------------------------------------------- |
| **Component families** | 57                                                |
| **Themes**             | 3 — `graphite`, `noix`, `kingfisher`              |
| **Colour modes**       | 2 — light and dark, in every theme                |
| **Density axes**       | 2 — tables and pages, three steps each            |
| **Role tokens**        | 71, each one bound by every theme in both modes   |
| **Label keys**         | 213, with English defaults and a German catalogue |

Of the 57 families, 49 are exported from the package's main entry point and 8 live behind their own import path because they carry a third-party library — see [Importing components](/brix/getting-started/importing-components/).

Every figure above was derived from the source on 2026-12-05. The family count in particular moves: families are added, and a directory becomes a family the day something public points into it.

## What brix is built on

The components are Vue 3 single-file components. Under them: [reka-ui](https://reka-ui.com/) for the headless behaviour of the overlays and form primitives, [class-variance-authority](https://cva.style/) for component variants, `tailwind-merge` and `clsx` so that a class you pass in wins over the one the component draws, and [`@vueuse/core`](https://vueuse.org/) for a handful of browser concerns.

Eight families each carry a library of their own — a charting library, two editors, an image cropper, a date library — and those are declared as *optional* peer dependencies, so a consumer who never renders an editor never installs one.

brix ships **source, not a build**. There is no `dist` and no compile step: your bundler compiles the components and your Tailwind compiles their classes. That is what lets a theme, a colour mode and an accent set all change the same utility at runtime.

## Requirements

- Node 22 or newer
- Vue 3.5 and Tailwind CSS 4 in the consuming application
- TypeScript 5.8 or newer, because the package ships TypeScript

## Next steps

- [Install brix](/brix/getting-started/installation/) and set up the one stylesheet it needs.
- [Import components](/brix/getting-started/importing-components/) from the barrel, or from a family's own door.
- Read [Themes and modes](/brix/guide/themes-and-modes/) before you write a theme of your own — no playground page can teach it.
- Browse the [component families](/brix/reference/component-families/), each with a link to its playground page.

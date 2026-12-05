---
title: Importing components
description: The main entry point, the eight families behind their own door, the ninth door beside them, and why any of them live there.
sidebar:
  order: 3
---

Most components come from one import:

```ts
import { Button, Dialog, Tabs } from '@noix-dev/brix-vue';
```

Forty-nine of the fifty-seven families are exported from that entry point, together with a few helpers they need — `cn`, `createSessionMonitor`, `createUpdateCheck` and the types the components take.

## The eight families behind their own door

Eight families are **not** in that barrel. Each of them either carries a third-party library or imports a family that does, and each has its own import path:

```ts
import { DatePicker } from '@noix-dev/brix-vue/date-picker';
import { DateRangePicker } from '@noix-dev/brix-vue/date-range-picker';
import { DateTimePicker } from '@noix-dev/brix-vue/date-time-picker';
import { ImageCropDialog } from '@noix-dev/brix-vue/image-crop-dialog';
import { ImageUpload } from '@noix-dev/brix-vue/image-upload';
import { RichEditor } from '@noix-dev/brix-vue/rich-editor';
import { CodeEditor } from '@noix-dev/brix-vue/code-editor';
import { BarChart, StackedBarChart } from '@noix-dev/brix-vue/chart';
```

**A ninth door opens one component, not a family.** `CommentComposer` carries no library of its own, but it renders the rich editor, so its module graph reaches tiptap. It therefore has a door while the rest of its family — `CommentMessage` and `CommentThread` — stays in the barrel, the way `FileUpload` stays beside `ImageUpload`:

```ts
import { CommentComposer } from '@noix-dev/brix-vue/comment-composer';
```

The libraries are declared as **optional** peer dependencies. If you render one of these families, install its libraries yourself; if you never render one, you install none of them.

| Import path                            | Install beside it                                                                                 |
| -------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `@noix-dev/brix-vue/date-picker`       | `@internationalized/date`                                                                         |
| `@noix-dev/brix-vue/date-range-picker` | `@internationalized/date`                                                                         |
| `@noix-dev/brix-vue/date-time-picker`  | `@internationalized/date`                                                                         |
| `@noix-dev/brix-vue/image-crop-dialog` | `cropperjs`                                                                                       |
| `@noix-dev/brix-vue/image-upload`      | `cropperjs` — it has no library of its own, but it statically imports the crop dialog             |
| `@noix-dev/brix-vue/rich-editor`       | `@tiptap/vue-3`, `@tiptap/starter-kit`, `@tiptap/extension-link`                                  |
| `@noix-dev/brix-vue/code-editor`       | `codemirror`, `@codemirror/state`, `@codemirror/view`, `@codemirror/language`, `@lezer/highlight` |
| `@noix-dev/brix-vue/chart`             | `chart.js`, `vue-chartjs`                                                                         |
| `@noix-dev/brix-vue/comment-composer`  | the three tiptap packages — it has no library of its own, but it renders the rich editor          |

The exact version range each one wants is in [Packages and exports](/brix/reference/packages-and-exports/).

### Why a door rather than the barrel

A bundler resolves every import in an entry point, whether or not you render what it leads to. Behind a single barrel, an optional peer you had not installed would be a **failed build for a component you never used** — an absent component would present as a broken application.

The alternative that was weighed and rejected was loading them asynchronously behind the barrel, which moves the failure from build time to run time: you would meet the missing library in front of a user rather than in CI.

The cost is that a family's import path depends on whether it carries a library, which is something you have to know — hence this page. The list is closed on purpose: a family that later gained a library would have to move behind a door, and that would change its import path, which is a breaking change for whoever imports it.

### Four notes that have caught people out

**The date library is three doors, not one.** It is reached through the calendar panel, which the range and date-and-time pickers import from the single-date one. Making the calendar a single optional family would mean you could end up with no date field at all.

**"Optional" does not mean "absent" for the date library.** `reka-ui`, which the rest of the components use, depends on `@internationalized/date` directly, so it is in your dependency tree even when you declare nothing. Declare it anyway if you render a date field: the three doors rely on you doing so, and a transitive copy is not a contract.

**`cropperjs` is the other kind.** Nothing puts it in your tree unless you ask for it, so an application that never imports the two cropper paths installs and builds without it.

**`FileUpload` is in the barrel.** The plain file dropzone needs no library. Only the image field that crops is behind a door.

## What the entry points mean

brix ships source rather than a build. There is no `dist`, and each package's `exports` map points straight at its source files. Two things follow that are worth knowing:

- **The `exports` map is the public API.** A component is importable exactly when the barrel exports it or a subpath points into it. Anything else inside the package is private, and may be moved or renamed without that counting as a breaking change.
- **Your toolchain compiles it.** Your bundler compiles the Vue components and your Tailwind compiles their classes — which is precisely what lets a theme, a colour mode and an accent set all change the same utility at runtime, without a rebuild.

### What is deliberately not exported

The package draws its own small glyphs — chevrons, a check, a magnifier, a cross — and **does not export them**, and takes no icon package as a dependency, so you are not bound to anyone's icon set. You cannot import "the same chevron as the select"; you pass your own through the slot the component gives you, which every component that draws a glyph has. See [Building on brix](/brix/guide/building-on-brix/#icons-are-slots).

## Next steps

- [Component families](/brix/reference/component-families/) — all 57, with a link to each one's playground page.
- [Packages and exports](/brix/reference/packages-and-exports/) — every entry point and every peer dependency, with its version range.
- [Building on brix](/brix/guide/building-on-brix/) — the rules that fail quietly if you break them.

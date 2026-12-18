---
title: Importing components
description: The main entry point of each component package, the paths behind their own door in each, and why any of them live there.
sidebar:
  order: 3
---

Most components come from one import:

```ts
// Vue
import { Button, Dialog, Tabs } from '@noix-dev/brix-vue';
// React
import { Button, Dialog, Tabs } from '@noix-dev/brix-react';
```

brix has 103 component families, and both packages hold all of them, split the same way:

- **`@noix-dev/brix-vue`** holds all 103. Ninety-two come from the main entry point. Eleven have their own import path, and a twelfth path opens one component of a family the main entry point otherwise carries.
- **`@noix-dev/brix-react`** holds all 103 too. Ninety-two come from the main entry point. Eleven have their own import path, and a twelfth path opens `CommentComposer`, as in Vue.

Beside the components, both main entry points export a few helpers: `cn`, the label provider and hook, `useToasts`, `createUpdateCheck` and the session monitor. The [functions reference](/brix/reference/functions/) lists them per package. The label provider is `createUiLabels` (for the whole application) and `provideUiLabels` (for a subtree) in Vue, and `UiLabelsProvider` in React.

## The Vue families behind their own door

Eleven Vue families are **not** in the main entry point. Each of them either carries a third-party library or imports a family that does, and each has its own import path:

```ts
import { DatePicker } from '@noix-dev/brix-vue/date-picker';
import { DateRangePicker } from '@noix-dev/brix-vue/date-range-picker';
import { DateTimePicker } from '@noix-dev/brix-vue/date-time-picker';
import { ImageCropDialog } from '@noix-dev/brix-vue/image-crop-dialog';
import { ImageUpload } from '@noix-dev/brix-vue/image-upload';
import { RichEditor } from '@noix-dev/brix-vue/rich-editor';
import { CodeEditor } from '@noix-dev/brix-vue/code-editor';
import { BarChart, StackedBarChart, LineChart } from '@noix-dev/brix-vue/chart';
import { CalendarView } from '@noix-dev/brix-vue/calendar-view';
import { MonthNavigator } from '@noix-dev/brix-vue/month-navigator';
import { QrCode } from '@noix-dev/brix-vue/qr-code';
```

**A twelfth door opens one component, not a family.** `CommentComposer` carries no library of its own, but it renders the rich editor, so its module graph reaches tiptap. It therefore has a door while the rest of its family, `CommentMessage` and `CommentThread`, stays in the main entry point, the way `FileUpload` stays beside `ImageUpload`:

```ts
import { CommentComposer } from '@noix-dev/brix-vue/comment-composer';
```

The libraries are declared as **optional** peer dependencies. If you render one of these families, install its libraries yourself. If you never render one, you install none of them.

| Import path                            | Install beside it                                                                                 |
| -------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `@noix-dev/brix-vue/date-picker`       | `@internationalized/date`                                                                         |
| `@noix-dev/brix-vue/date-range-picker` | `@internationalized/date`                                                                         |
| `@noix-dev/brix-vue/date-time-picker`  | `@internationalized/date`                                                                         |
| `@noix-dev/brix-vue/image-crop-dialog` | `cropperjs`                                                                                       |
| `@noix-dev/brix-vue/image-upload`      | `cropperjs`: it has no library of its own, but it statically imports the crop dialog              |
| `@noix-dev/brix-vue/rich-editor`       | `@tiptap/vue-3`, `@tiptap/starter-kit`, `@tiptap/extension-link`                                  |
| `@noix-dev/brix-vue/code-editor`       | `codemirror`, `@codemirror/state`, `@codemirror/view`, `@codemirror/language`, `@lezer/highlight` |
| `@noix-dev/brix-vue/chart`             | `chart.js`, `vue-chartjs`                                                                         |
| `@noix-dev/brix-vue/calendar-view`     | `@internationalized/date`: it has no library of its own, but it imports the date picker's calendar |
| `@noix-dev/brix-vue/month-navigator`   | `@internationalized/date`: it has no library of its own, but it imports the date picker's calendar |
| `@noix-dev/brix-vue/comment-composer`  | the three tiptap packages: it has no library of its own, but it renders the rich editor           |
| `@noix-dev/brix-vue/qr-code`           | `uqr`                                                                                             |

The rich editor's presets (mentions, tables, images) need more tiptap packages, and the code editor's `diagnostics` need `@codemirror/lint`. The exact version range each one wants is in [Packages and exports](/brix/reference/packages-and-exports/).

### Why a door rather than the main entry point

A bundler resolves every import in an entry point, whether or not you render what it leads to. Behind a single entry point, an optional peer you had not installed would be a **failed build for a component you never used**.

The alternative was loading them asynchronously behind the main entry point. That moves the failure from build time to run time: you would meet the missing library in front of a user rather than in CI.

The cost is that a family's import path depends on whether it carries a library. A family that later gained a library would have to move behind a door, and that would change its import path, which is a breaking change for whoever imports it.

### Four notes that have caught people out

**The date library is five doors, not one.** It is reached through the calendar panel, which the range and date-and-time pickers, the calendar view and the month navigator import from the single-date one.

**"Optional" does not mean "absent" for the date library.** `reka-ui`, which the rest of the Vue components use, depends on `@internationalized/date` directly, so it is in your dependency tree even when you declare nothing. Declare it anyway if you render a date field, a calendar view or a month navigator: the five doors rely on you doing so, and a transitive copy is not a contract.

**`cropperjs` is the other kind.** Nothing puts it in your tree unless you ask for it, so an application that never imports the two cropper paths installs and builds without it. `uqr`, the QR code's generator, is the same kind.

**`FileUpload` is in the main entry point.** The plain file dropzone needs no library. Only the image field that crops is behind a door.

## The React families behind their own door

The React package has the same twelve doors as Vue, under the same names and for the same reason:

```ts
import { DatePicker } from '@noix-dev/brix-react/date-picker';
import { DateRangePicker } from '@noix-dev/brix-react/date-range-picker';
import { DateTimePicker } from '@noix-dev/brix-react/date-time-picker';
import { ImageCropDialog } from '@noix-dev/brix-react/image-crop-dialog';
import { ImageUpload } from '@noix-dev/brix-react/image-upload';
import { RichEditor } from '@noix-dev/brix-react/rich-editor';
import { CodeEditor } from '@noix-dev/brix-react/code-editor';
import { BarChart, StackedBarChart, LineChart } from '@noix-dev/brix-react/chart';
import { CalendarView } from '@noix-dev/brix-react/calendar-view';
import { MonthNavigator } from '@noix-dev/brix-react/month-navigator';
import { CommentComposer } from '@noix-dev/brix-react/comment-composer';
import { QrCode } from '@noix-dev/brix-react/qr-code';
```

`CommentMessage` and `CommentThread` come from the main entry point, as in Vue.

| Import path                              | Install beside it                                                                                 |
| ---------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `@noix-dev/brix-react/date-picker`       | `react-aria`, `react-stately`, `@internationalized/date`                                          |
| `@noix-dev/brix-react/date-range-picker` | `react-aria`, `react-stately`, `@internationalized/date`                                          |
| `@noix-dev/brix-react/date-time-picker`  | `react-aria`, `react-stately`, `@internationalized/date`                                          |
| `@noix-dev/brix-react/image-crop-dialog` | `cropperjs`                                                                                       |
| `@noix-dev/brix-react/image-upload`      | `cropperjs`: it has no library of its own, but it statically imports the crop dialog              |
| `@noix-dev/brix-react/rich-editor`       | `@tiptap/core`, `@tiptap/starter-kit`, `@tiptap/extension-link`                                   |
| `@noix-dev/brix-react/code-editor`       | `codemirror`, `@codemirror/state`, `@codemirror/view`, `@codemirror/language`, `@lezer/highlight` |
| `@noix-dev/brix-react/chart`             | `chart.js`                                                                                        |
| `@noix-dev/brix-react/calendar-view`     | `react-aria`, `react-stately`, `@internationalized/date`: it imports the date picker's calendar    |
| `@noix-dev/brix-react/month-navigator`   | `react-aria`, `react-stately`, `@internationalized/date`: it imports the date picker's calendar    |
| `@noix-dev/brix-react/comment-composer`  | the three tiptap packages: it has no library of its own, but it renders the rich editor           |
| `@noix-dev/brix-react/qr-code`           | `uqr`                                                                                             |

The lists differ from Vue's in two ways:

- **The date doors need two more packages.** The React calendar is built on `react-aria` and `react-stately`, so the three date paths, the calendar view and the month navigator need them beside `@internationalized/date`, which is all the Vue date paths need.
- **The React package needs no wrapper package.** The rich editor takes `@tiptap/core` where Vue takes `@tiptap/vue-3`, and the chart takes `chart.js` alone, without a counterpart of `vue-chartjs`.

A package on both lists has the same range in both. An application that never imports these paths installs and builds without them.

**In Vue the date library is always installed; in React it is not.** `reka-ui` depends on `@internationalized/date`, so every Vue application has it. In React nothing the main entry point uses brings it, so an application that renders a date field or a calendar view installs all three packages itself.

## What the entry points mean

brix ships source rather than a build. There is no `dist`, and each package's `exports` map points straight at its source files. Two things follow:

- **The `exports` map is the public API.** A component is importable exactly when the main entry point exports it or a subpath points into it. Anything else inside the package is private, and may be moved or renamed without that counting as a breaking change.
- **Your toolchain compiles it.** Your bundler compiles the components and your Tailwind compiles their classes. That is what lets a theme, a colour mode and an accent set all change the same utility at runtime, without a rebuild.

### What is deliberately not exported

The packages draw their own small glyphs (chevrons, a check, a magnifier, a cross) and **do not export them**. They take no icon package as a dependency, so you are not bound to anyone's icon set. You pass your own glyph through the slot the component gives you in Vue, or through the matching prop in React. See [Building on brix](/brix/guide/building-on-brix/#icons-are-slots).

## Next steps

- The [component reference](/brix/components/button/): props, events and slots of every family, for Vue and React.
- [Packages and exports](/brix/reference/packages-and-exports/): every entry point and every peer dependency, with its version range.
- [Building on brix](/brix/guide/building-on-brix/): the rules that fail quietly if you break them.

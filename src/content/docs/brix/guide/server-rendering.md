---
title: Server rendering
description: Which Vue components render on a server and hydrate without a warning, which are client-only, and what an application rendered on a server has to do.
sidebar:
  order: 7
---

An application can render its pages on a server and hydrate them in the browser. For the Vue package, brix promises that for most of what it ships. The React package makes no such promise: nothing in it is tested under a server.

## What is promised

**Every component in the main entry point of `@noix-dev/brix-vue`** renders on a server and hydrates in the browser without a warning.

So do seven of the paths with their own door (see [Importing components](/brix/getting-started/importing-components/)):

- `@noix-dev/brix-vue/calendar-view`
- `@noix-dev/brix-vue/date-picker`
- `@noix-dev/brix-vue/date-range-picker`
- `@noix-dev/brix-vue/date-time-picker`
- `@noix-dev/brix-vue/month-navigator`
- `@noix-dev/brix-vue/qr-code`
- `@noix-dev/brix-vue/rich-editor`

The QR code loads its generator only once it has mounted, so the server draws its loading state and the browser draws the code.

## What is client-only

The other five doors are client-only:

| Path | Why |
| --- | --- |
| `@noix-dev/brix-vue/chart` | Hydrating it failed in the test setup. |
| `@noix-dev/brix-vue/code-editor` | Its server markup does not match what the browser draws. |
| `@noix-dev/brix-vue/image-crop-dialog` | It cannot even be imported on a server: the cropper library needs the browser when it loads. |
| `@noix-dev/brix-vue/image-upload` | The same: it imports the crop dialog. |
| `@noix-dev/brix-vue/comment-composer` | Not tested. Treat it as client-only. |

Render these on the client only, in whatever way your framework offers. In Nuxt that is `<ClientOnly>`: see [Using brix from Nuxt](/brix/guide/nuxt/). Import the crop dialog and the image field on the client only too, because a plain import fails on the server before anything is rendered. In plain Vue that is an async component rendered once the page has mounted:

```vue
<script setup lang="ts">
import { defineAsyncComponent, onMounted, ref } from 'vue';

const mounted = ref(false);
onMounted(() => (mounted.value = true));
const ImageUpload = defineAsyncComponent(() =>
  import('@noix-dev/brix-vue/image-upload').then((module) => module.ImageUpload),
);
</script>

<template>
  <ImageUpload v-if="mounted" />
</template>
```

## Give the language

The components that write dates, times, numbers, money or time zones read `<html lang>` only after they have mounted. That keeps the server's markup and the browser's first render equal. Without a language, the first paint is in each component's default language and switches after mount.

Give the language once, and the server writes it too:

```ts
import { createUiLanguage } from '@noix-dev/brix-vue';

app.use(createUiLanguage('en-GB'));
```

`provideUiLanguage(language)` sets it for part of the page and takes a ref or a getter, so switching it rewrites every component below. A component's own `locale` prop wins over both. For the date components and the calendar view, a date defaults provider's `locale` comes before the provided language.

`<html lang>` is read once, after mount. If your application switches language while it runs, provide a ref through `provideUiLanguage` and change that.

Some components default to the runtime's language: the cron field, the relative time, the timeline and the calendar view, and the numbers of the segmented bar, the filter check menu and the text limit counter. The last three take the provided language but never read `<html lang>`. A server and a browser can disagree on the runtime's language, so give the language whenever the page is rendered on a server.

## Give the time zone and the moment

Nothing provides a time zone or the current time. Some components read both while they render, so a server and a browser in different time zones, or on different sides of midnight, a minute or a second, can draw different markup, and hydration reports it:

- **The timer chip.** A running chip's accessible name gives its start time in the time zone of whatever renders it, which on a server is the server's. The chip has no `time-zone` prop. Its running time is read from the clock.
- **The cron field's preview** uses the runtime's time zone without `time-zone` and the current time without `now`.
- **The timeline** measures its days and times from the moment it was set up without `now`, in the runtime's time zone without `time-zone`.
- **The relative time** follows the clock without `now`.
- **The calendar view** draws today and the now line from the clock without `now`, in the runtime's time zone without `time-zone`.

Give `time-zone` and `now` where a component takes them.

See [Functions](/brix/reference/functions/) for `createUiLanguage`, `provideUiLanguage` and `useUiLanguage`.

## Raise toasts on the client

Where there is no document, `toast()` and its siblings do nothing. In development the first such call in a process logs one warning. The toast queue would otherwise be shared by every request the server handles.

Raise a toast from an event handler or after mount. A `ToastHost` renders empty on the server and shows the toasts raised in the browser.

This also means a call in a web worker, or in a unit test without a document, queues nothing.

## Overlays appear after hydration

An open `Dialog` or `PopoverPanel` writes none of its panel into the server's markup. It appears once the page has hydrated, without a warning. If you name a portal target ([`createPortalTarget`](/brix/reference/functions/)) for a page rendered on a server, give it as a selector: no element exists while the server renders.

## Start the session monitor and the update check on the client

`start()` of `createSessionMonitor` and of `createUpdateCheck` uses the browser's `window` and `document`. Call it in the browser, for example after mount. The components that only read a monitor are fine on the server.

## Known exceptions

- **A timeline group that is open on the first render** takes its list id from a counter. Two server renders then differ, and hydration can report a mismatch. Leave groups shut on the first render, or render that timeline on the client.
- **`Tabs` with `overflow="menu"`** draws its menu only in the browser. The server draws the tab bar, and a narrow screen switches to the menu after mount.
- **A date and time field shows an instant in a time zone.** Without `time-zone` it uses the zone of whatever renders it, which on a server is the server's. Give `time-zone` when that is not your reader's zone.

## What was tested, and what was not

Every component's usage example is rendered twice where there is no DOM at all, and must give equal markup, no warning and no timer left running. That run compiles the components for a server. It is then rendered with the browser's globals hidden and hydrated in a simulated browser at a desktop width, and the components that switch on a screen width once more at a phone's width, and must give no warning. That run hydrates markup built from components compiled for the browser.

One framework's server build is tested. The brix release builds a Nuxt application from the packed packages and checks what its server sends: see [Using brix from Nuxt](/brix/guide/nuxt/). A person checked that application in a browser by hand, three times on one day.

Not tested:

- hydration in a real browser, beyond those hand checks of the Nuxt application
- streaming rendering
- a server build of any framework other than Nuxt
- a server and a browser in different time zones, with different default languages, or with time passing between the server render and hydration
- the async component above for the client-only paths: no test runs it

## Next steps

- [Using brix from Nuxt](/brix/guide/nuxt/) — a whole Nuxt application, file by file.
- [Importing components](/brix/getting-started/importing-components/) — the paths with their own door.
- [Wording and labels](/brix/guide/labels/) — the words the components draw, which are a separate setting from the language.
- [Building on brix](/brix/guide/building-on-brix/) — the other things a component expects from its host.

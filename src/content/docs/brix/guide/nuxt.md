---
title: Using brix from Nuxt
description: A Nuxt application that renders brix on the server, file by file, with the settings it needs and the ones it does not.
sidebar:
  order: 8
---

Nuxt renders pages on the server by default, so everything on [Server rendering](/brix/guide/server-rendering/) applies. This page shows a whole Nuxt application, file by file. It is the application the brix release builds from the packed packages with Nuxt 4.7.1. The release serves it with the built server and with `nuxt dev`, and checks what the server writes.

It is the smallest application that passed. Each setting was removed once and kept only if something failed without it. Two are kept although nothing fails without them: `lang` and the link door.

## Install

Install `nuxt`, `@noix-dev/brix-vue`, `@noix-dev/brix-core` and `@noix-dev/brix-tokens`. Add `chart.js` and `vue-chartjs` if you use the chart. As development dependencies, install `tailwindcss` and `@tailwindcss/vite`.

## nuxt.config.ts

The Tailwind Vite plugin goes in `vite.plugins`. Without it the CSS is not compiled, and no component class reaches it. `css` names one file. `app.head.htmlAttrs` holds the document's language.

```ts
import tailwindcss from '@tailwindcss/vite';

export default defineNuxtConfig({
    css: ['~/assets/app.css'],
    vite: { plugins: [tailwindcss()] },
    app: { head: { htmlAttrs: { lang: 'de' } } },
});
```

### Not needed

Measured with Nuxt 4.7.1, these settings are not needed: `build.transpile` for the brix packages, `vite.optimizeDeps` and `ssr: true`. Each was removed once, and the build, the built server and `nuxt dev` all passed. Nuxt compiles the packages' source, and its dev server pre-bundles the components on its own.

## assets/app.css

Put every import in this one file, the one entry of `css`. Each entry is its own Tailwind root: spread over three entries, the build stays green and every component class is gone. [Installation](/brix/getting-started/installation/#set-up-the-stylesheet) says why.

Put the font shortcut first. As the last import, the build warns that `@import` rules must precede all other rules, and the built CSS holds no `@import` at all. The fonts are then silently gone.

The second theme is there because the reader can choose a theme.

```css
@import '@noix-dev/brix-tokens/fonts.css';
@import '@noix-dev/brix-tokens';
@import '@noix-dev/brix-tokens/themes/kingfisher.css';
@import '@noix-dev/brix-tokens/themes/graphite.css';
@import '@noix-dev/brix-vue/styles.css';
```

## plugins/brix.ts

The plugin sets up four things.

- **Labels and language.** `createUiLabels` takes a label catalogue, German here, and `createUiLanguage('de')` gives the language. Without the catalogue, the date field's clear button is named "Clear". Without the language, the calendar view's title reads "December 2026". See [Wording and labels](/brix/guide/labels/).
- **The link door.** `createLinkDoor` with `NuxtLink` makes brix draw its links with `NuxtLink`. Without the door, brix draws the `RouterLink` that Nuxt registers, and the served link is the same. The release check cannot tell the two apart in the markup.
- **The boot script.** It is set here with `useHead`, not in `nuxt.config.ts`. Imported there, `@noix-dev/brix-core` made `nuxt dev` warn under Node 24 ("Stripping types is currently unsupported for files under node_modules"), because the packages ship TypeScript source.
- **The stored theme and mode,** on `<html>`. See below.

### One fixed theme

If your application has one theme and no choice, write `'data-brix-theme': 'kingfisher'` beside `lang` in `app.head.htmlAttrs`. You do not need the cookie code in the plugin below.

### A theme and mode the reader chooses

Do not write the theme in `htmlAttrs` then. A constant `data-brix-theme` there was seen in a browser to overwrite the stored theme on hydration.

Keep the stored appearance in cookies instead:

- `setAppearanceStorage(cookieStorage())` stores the choice in cookies, and the boot script reads them with `source: 'cookie'`.
- On the server, the plugin reads the two cookies with `useCookie` and gives `useHead` reactive `htmlAttrs`. The server then renders the stored theme and the dark class.
- In the browser, the two values follow the document after `initAppearance` and after every change. A later update of the head writes the current choice.

A stored `system` mode cannot be known on a server. The server writes no dark class, and the boot script sets it from the reader's colour scheme before the page paints.

### Caching

The served HTML differs by the two cookies. A shared cache, such as a CDN or `routeRules` with `swr` or `isr`, must vary by them or not cache the page. A prerendered page sees no cookie. It carries the fallback theme until the boot script applies the stored values.

```ts
import {
    appearanceBootScript,
    asThemeName,
    asThemePreference,
    cookieStorage,
    initAppearance,
    setAppearanceStorage,
    subscribeAppearance,
} from '@noix-dev/brix-core';
import labels from '@noix-dev/brix-core/catalogues/de.json';
import { createLinkDoor, createUiLabels, createUiLanguage } from '@noix-dev/brix-vue';
import { NuxtLink } from '#components';

const PREFIX = 'workshop';
const THEMES = ['kingfisher', 'graphite'];
const FALLBACK_THEME = 'kingfisher';

/** A cookie's value as `cookieStorage` wrote it, or `null` when it cannot be decoded. */
function decode(value: string): string | null {
    try {
        return decodeURIComponent(value);
    } catch {
        return null;
    }
}

export default defineNuxtPlugin((nuxtApp) => {
    nuxtApp.vueApp.use(createUiLabels(labels));
    nuxtApp.vueApp.use(createUiLanguage('de'));
    nuxtApp.vueApp.use(createLinkDoor({ component: NuxtLink, prop: 'to' }));

    // The stored appearance lives in cookies, so the server renders it: the theme, and the dark
    // class for a stored dark mode. A stored `system` cannot be known on a server, so the class
    // is left to the boot script then. The served HTML therefore varies by these two cookies: a
    // shared cache (a CDN, `routeRules` with `swr` or `isr`) must vary by them or not cache the
    // page, and a prerendered page sees no cookie and carries the fallback, which the boot script
    // replaces with the stored values before the page paints.
    const storedTheme = useCookie<string | null>(`${PREFIX}.theme`, { decode, readonly: true });
    const storedMode = useCookie<string | null>(`${PREFIX}.mode`, { decode, readonly: true });
    const theme = ref(asThemeName(storedTheme.value, THEMES, FALLBACK_THEME));
    const mode = asThemePreference(storedMode.value);
    const dark = ref<boolean | null>(mode === 'system' ? null : mode === 'dark');

    useHead({
        htmlAttrs: {
            'data-brix-theme': theme,
            class: computed(() => (dark.value === true ? 'dark' : undefined)),
        },
        script: [
            {
                innerHTML: appearanceBootScript({
                    prefix: PREFIX,
                    fallbackTheme: FALLBACK_THEME,
                    knownThemes: THEMES,
                    source: 'cookie',
                }),
            },
        ],
    });

    if (import.meta.client) {
        setAppearanceStorage(cookieStorage());
        // The head manager writes these two values on every render of the head, so they mirror
        // the document: once now, after the boot script and `initAppearance` have applied the
        // stored values (under `system`, the class the OS scheme gave), and after every change.
        const mirror = () => {
            const root = document.documentElement;
            theme.value = root.dataset.brixTheme ?? FALLBACK_THEME;
            dark.value = root.classList.contains('dark');
        };
        initAppearance(PREFIX, FALLBACK_THEME, THEMES);
        mirror();
        subscribeAppearance(mirror);
    }
});
```

## pages/index.vue

- **On the server.** The components from the main entry point, the date picker and the calendar view render on the server. `@internationalized/date` did not need to be in the manifest.
- **Client-only components.** The chart is client-only. Draw it inside `<ClientOnly>`, here with a fallback text. Install its optional peers, `chart.js` and `vue-chartjs`, or the build fails, although the server never draws the chart. The other client-only paths take the same wrapper. The crop dialog and the image field must also be imported on the client only: see [Server rendering](/brix/guide/server-rendering/#what-is-client-only).
- **Toasts** are raised in the browser, here from a click.
- **Overlays.** The dialog and the date field's calendar draw nothing on the server. They appear after hydration.

```vue
<script setup lang="ts">
import { toast } from '@noix-dev/brix-core';
import {
    Badge,
    Breadcrumbs,
    Button,
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    DataTable,
    Dialog,
    ToastHost,
    type BreadcrumbItem,
    type DataTableColumn,
    type TableSort,
} from '@noix-dev/brix-vue';
import { CalendarView, type CalendarEvent } from '@noix-dev/brix-vue/calendar-view';
import { DatePicker } from '@noix-dev/brix-vue/date-picker';
import { BarChart } from '@noix-dev/brix-vue/chart';
import { ref } from 'vue';

const trail: BreadcrumbItem[] = [
    { label: 'Workshop', to: '/customers' },
    { label: 'Job 1042' },
];
const columns: DataTableColumn[] = [
    { key: 'tag', label: 'Tag' },
    { key: 'job', label: 'Job' },
];
const rows = [
    { tag: 'W-1043', job: 'New chain' },
    { tag: 'W-1044', job: 'Tyre change' },
];
const visibleKeys = ref(['tag', 'job']);
const sort = ref<TableSort>(null);
const dropOff = ref('2026-12-10');
const open = ref(false);
const events: CalendarEvent[] = [{ id: 1, title: 'Wheel build', start: '2026-12-09T11:30:00+01:00' }];
</script>

<template>
    <main>
        <Breadcrumbs :items="trail" />
        <Card>
            <CardHeader>
                <CardTitle>Repair job 1042</CardTitle>
            </CardHeader>
            <CardContent>
                <Badge>In workshop</Badge>
                <Button @click="open = true">Show job</Button>
                <Button @click="toast.success('Job W-1043 is ready for pick-up')">Mark as ready</Button>
                <Dialog v-model:open="open" title="Repair job 1042">New rear tyre.</Dialog>
                <DatePicker v-model="dropOff" aria-label="Drop-off date" />
            </CardContent>
        </Card>
        <CalendarView
            :events="events"
            date="2026-12-09"
            time-zone="Europe/Berlin"
            now="2026-12-09T10:00:00+01:00"
        />
        <DataTable
            v-model:visible-keys="visibleKeys"
            v-model:sort="sort"
            :columns="columns"
            :rows="rows"
            :row-key="(row) => row.tag"
        >
            <template #cell:tag="{ row }">{{ row.tag }}</template>
            <template #cell:job="{ row }">{{ row.job }}</template>
        </DataTable>
        <ClientOnly>
            <template #fallback><p>The chart is drawn in the browser.</p></template>
            <BarChart :labels="['Mon', 'Tue', 'Wed']" :values="[4, 7, 5]" />
        </ClientOnly>
        <ToastHost />
    </main>
</template>
```

## What was checked

The release check reads what the built server sends for this page:

- every component's markup and the breadcrumb's link
- German from the language and from the label catalogue
- the boot script
- `<html>` with the stored theme and dark class, the fallback without cookies or for an unknown theme, and no dark class for a stored `system` mode
- no chart in the server's markup
- the component classes, both themes and the font import in the built CSS

`nuxt dev` then serves the same page and its modules with no error in its log.

The release check runs no browser. A browser hydrated the application once, by hand, on 2026-12-12: Chromium, about 800px wide, on the built server and under `nuxt dev`. The stored theme and dark class held after hydration, and a stored `system` mode followed the colour scheme. The console showed no hydration warning and no error. The dialog opened and closed, a toast showed, the date field's calendar opened with a German month name, the chart drew after mount and the font loaded.

Not checked: Safari and Firefox, a phone width, a change of the system colour scheme while the page is open, a navigation between two pages, streaming, and whether anything flashes before the first paint on a slow connection.

## Next steps

- [Server rendering](/brix/guide/server-rendering/) — what renders on a server and what is client-only.
- [Themes and modes](/brix/guide/themes-and-modes/) — the themes and the dark mode.
- [Importing components](/brix/getting-started/importing-components/) — the paths with their own door.

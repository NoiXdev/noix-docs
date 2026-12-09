---
title: Settings
description: Every Shotix setting with its default in the app and on the command line, and the keys of a .shotix.json file.
sidebar:
  order: 1
---

Shotix takes full-page screenshots of websites at several sizes, in light and dark, in the app and with the `shotix` command. This page lists every setting. [Install Shotix](/shotix/getting-started/install/) first if you have not yet.

## Screenshot settings

These are the settings a [preset or collection](/shotix/guide/collections-and-presets/) saves. The app and the command line have different defaults.

| Setting | In the app | App default | Command line | Command-line default | Key in a file |
|---|---|---|---|---|---|
| [Sizes](/shotix/getting-started/first-screenshots/#choose-the-sizes) | **Sizes** | 1520 × 949 and 390 × 774 | `--sizes`, or `--widths` with `--height` | `1520x949,390x774` | `sizes` |
| [Colour scheme](/shotix/getting-started/first-screenshots/#choose-the-colour-scheme) | **Colour scheme** | **Both** | `--theme` | `light` | `themes` |
| [Pixel density](/shotix/guide/options/#pixel-density) | **Pixel density** | **1×** | `--dpr` | `1` | `dpr` |
| [Extra wait](/shotix/guide/options/#extra-wait-ms) | **Extra wait (ms)** | 0 | `--wait` | `0` | `wait` |
| [Mobile rendering](/shotix/guide/options/#mobile-rendering-touch-below-768-px) | **Mobile rendering (touch) below 768 px** | On | `--mobile`, `--no-mobile` | Off | `mobile` |
| [Hidden elements](/shotix/guide/options/#also-hide-css-selectors) | **Also hide (CSS selectors)** | None | `--hide` | None | `hide` |
| [Cookies](/shotix/guide/options/#set-cookies-before-loading) | **Set cookies before loading** | None | `--cookie` | None | `cookies` |
| [localStorage key](/shotix/guide/options/#localstorage-key-for-the-colour-scheme) | **localStorage key for the colour scheme** | None | `--storage-theme-key` | None | `storageThemeKey` |
| Page load timeout | Not shown | 60000 ms | `--timeout` | `60000` | `timeout` |
| [Output folder](/shotix/guide/options/#output-folder) | **Output folder** | `Shotix` in your Pictures folder | `--out` | `./shots` | `out`, never exported |
| [Subfolder for each run](/shotix/guide/options/#subfolder-for-each-run) | **Subfolder for each run** | On | `--subfolder`, `--no-subfolder` | Off | `subfolder` |

The page load timeout is how long a page may take to load before its image fails. `0` waits as long as the page takes. The app has no field for it: it uses the value of the preset or collection, 60 seconds unless an imported file says otherwise.

Shotix always hides common cookie banners and back-to-top buttons. Hidden elements add to that list.

## App settings

These apply to the whole app and are not part of a preset or collection.

| Setting | Default | Notes |
|---|---|---|
| Language (top right) | The system's language if it is English, German, French or Polish, otherwise English | |
| [Check for updates](/shotix/guide/updates/) | On | Under **Advanced settings**. |
| [Keep window on top](/shotix/guide/options/#keep-window-on-top) | Off | Next to **Check for updates**. Keeps the Shotix window above other windows. Takes effect at once and is remembered. |
| [Browser](/shotix/guide/options/#browser) | **Built-in** | Under **Advanced settings**. The command line uses it too, unless `--chrome` or `SHOTIX_CHROME` is given. |
| The list of sizes | 1520 × 949, 390 × 774, 1920 × 1080 | Sizes added with **+ custom** stay in the list until you remove them. |

Where these are stored: see [Troubleshooting](/shotix/reference/troubleshooting/#where-shotix-keeps-its-data).

## Environment variables

| Variable | Meaning |
|---|---|
| `SHOTIX_CHROME` | The path to a browser you installed. It takes precedence over the **Browser** setting, in the app and on the command line. |
| `SHOTIX_HOME` | A folder that replaces the usual places for settings and data, in the app and on the command line. |

See [Command line](/shotix/guide/command-line/#environment-variables).

## The .shotix.json file

A file that [Export…](/shotix/guide/collections-and-presets/#export) writes, and that **Import…**, `--collection` and `--preset` read. A preset file:

```json
{
  "schema": 1,
  "kind": "preset",
  "name": "Example sites",
  "settings": {
    "sizes": ["1520x949", "390x774"],
    "themes": ["light", "dark"],
    "dpr": 1,
    "mobile": true,
    "hide": ["#chat-widget"],
    "cookies": [{ "name": "intro", "value": "1" }],
    "storageThemeKey": "theme",
    "wait": 0,
    "timeout": 60000,
    "subfolder": true
  }
}
```

A collection file has `"kind": "collection"`, and next to `name` and `settings` also `urls`, a list of URLs, and `presetName`, the name of the preset it was linked to, or `null`.

| Key | Value |
|---|---|
| `sizes` | A list of `"WIDTHxHEIGHT"`. |
| `themes` | A list of `"light"` and `"dark"`. |
| `dpr` | A number above 0. |
| `mobile` | `true` or `false`. |
| `hide` | A list of CSS selectors. |
| `cookies` | A list of `{ "name": …, "value": … }`. |
| `storageThemeKey` | A key, or `null`. |
| `wait` | Milliseconds. |
| `timeout` | Milliseconds, `0` for none. |
| `subfolder` | `true` or `false`. |

A key you leave out takes its command-line default. An `out` in a file is ignored on import, but the command line uses it.

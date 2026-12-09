---
title: Troubleshooting
description: Fix a blocked browser download, banners in the image, half-finished animations, local sites, very long pages and damaged saved data, and find where Shotix keeps its data.
sidebar:
  order: 2
---

Shotix takes full-page screenshots of websites at several sizes, in light and dark. This page helps when something does not look or work as expected. [Install Shotix](/shotix/getting-started/install/) first if you have not yet.

## The browser download fails

On the first start, Shotix downloads a browser engine, about 130 MB. Offline, or in a company network that blocks such downloads, the setup ends with "The browser could not be set up." and the reason. **Try again** starts over.

If the download cannot work, use a browser that is already installed, such as Google Chrome or Microsoft Edge:

- **In the app:** open **Advanced settings**, and under **Browser** choose **Own browser**. Shotix fills in the path of a browser it finds, or choose **Choose…** to pick one. **Take screenshots** then works without the download. See [Browser](/shotix/guide/options/#browser).
- **With an environment variable:** set `SHOTIX_CHROME` to the path of the browser's program file. The `shotix` command uses it. The app sees it only when you start its program from the same terminal, after the `export` (on macOS `/Applications/Shotix.app/Contents/MacOS/shotix-app`, not `open`). Started from the Dock, the Start menu or an app launcher, the app does not see it: there, **Own browser** is the simpler way.

  ```bash
  # macOS
  export SHOTIX_CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
  # Linux
  export SHOTIX_CHROME=/usr/bin/google-chrome
  ```

  ```powershell
  # Windows (PowerShell)
  $env:SHOTIX_CHROME = "C:\Program Files\Google\Chrome\Application\chrome.exe"
  ```

- **On the command line:** pass `--chrome <path>` for one run.

"No browser could be started from this path." means there is no browser at the path, or it cannot be started. Check the path, or pick the program again with **Choose…**.

## A cookie banner or pop-up is still in the image

Shotix hides the banners of common cookie tools, but not every banner. Two ways out:

- Hide it: add its CSS selector to **Also hide (CSS selectors)**, or pass `--hide`. See [Also hide](/shotix/guide/options/#also-hide-css-selectors).
- Make the site think the choice is made: if the site keeps the consent in a cookie, set that cookie in **Set cookies before loading**, or pass `--cookie`. See [Cookies](/shotix/guide/options/#set-cookies-before-loading).

Save either in a [preset](/shotix/guide/collections-and-presets/#presets), so every site that needs it gets it.

## Sliders or animations are caught half-way

Shotix stops animations before it takes an image, and asks pages for reduced motion. Some sliders, fade-ins and overlays are moved by the page's own scripts and still change while the image is taken. Set an **Extra wait (ms)**, such as 1000 or 2000, so they settle first. On the command line: `--wait 2000`. See [Extra wait](/shotix/guide/options/#extra-wait-ms).

## The image shows the light version in dark mode

The site does not follow the system's colour scheme. If it has its own light/dark switch that remembers the choice in local storage, enter its key in **localStorage key for the colour scheme**. See [the localStorage key](/shotix/guide/options/#localstorage-key-for-the-colour-scheme).

## Local development sites

Shotix accepts any HTTPS certificate, including self-signed ones and those of local development sites. Write the address with its port, such as `https://localhost:8443/`, and with `http://` for a site without HTTPS. The port becomes part of the file name: `localhost-8443_home_1520_light.png`.

## A page fails with a timeout

"Timeout 60000ms exceeded loading …" means the page did not finish loading within 60 seconds. Check that the page loads in your browser. For a page that is just slow, pass a higher `--timeout` on the command line, or `0` to wait as long as it takes. In the app, the timeout comes from the preset or collection, and the app has no field for it. To change it, [export the preset](/shotix/guide/collections-and-presets/#export), change `timeout` in the file (see [the .shotix.json file](/shotix/reference/settings/#the-shotixjson-file)), and import it again with **Replace**. A file you write by hand with only `timeout` in it would take the command-line defaults for every other setting.

## Very long pages

Shotix scrolls through each page before it takes the image, so that content that loads on scroll is there. On pages that keep growing while you scroll, such as endless feeds, it stops scrolling after 60 seconds or 50,000 pixels down, whichever comes first, and takes the image of the page as it is then.

Very long pages give very large images. At **2×** or **3×** [pixel density](/shotix/guide/options/#pixel-density), each side of the image doubles or triples, so the files can become slow to open. Use **1×** for long pages if you do not need the detail.

## "HTTP 404" or another status next to an image

The image was taken, but the server answered with an error status, so it probably shows an error page. Check the URL. On the command line this is a warning: the exit code stays `0`.

## Where Shotix keeps its data

| | macOS | Windows | Linux |
|---|---|---|---|
| Collections, presets and settings | `~/Library/Application Support/dev.noix.shotix/library.json` | `%APPDATA%\dev.noix.shotix\library.json` | `~/.config/dev.noix.shotix/library.json` |
| The built-in browser | `~/Library/Application Support/dev.noix.shotix/browser` | `%APPDATA%\dev.noix.shotix\browser` | `~/.local/share/dev.noix.shotix/browser` |

On Linux, `$XDG_CONFIG_HOME` and `$XDG_DATA_HOME` take the place of `~/.config` and `~/.local/share` when they are set. With [`SHOTIX_HOME`](/shotix/guide/command-line/#environment-variables), the file is `<folder>/config/library.json` and the browser is in `<folder>/data/browser`.

To start over, quit Shotix and delete `library.json`. To free the space of the built-in browser, delete the `browser` folder. Shotix downloads it again when it needs it.

## "Your saved collections and presets were damaged and have been reset"

The file `library.json` is not valid, for example after an edit by hand. Shotix moved it aside and started with the defaults. The old file is kept next to it as `library.json.broken-<number>`, and the notice names its path. If you need something from it, open it in a text editor: it is plain JSON.

"Your collections and presets come from a newer version of Shotix. Changes will not be saved." means that a newer Shotix wrote the file. This version shows the defaults and does not overwrite the file. Update Shotix to get your collections back.

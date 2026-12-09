---
title: Command line
description: Take screenshots with the shotix command, with every option, saved collections and presets, JSON events, exit codes and use in CI.
sidebar:
  order: 3
---

Shotix takes full-page screenshots of websites at several sizes, in light and dark. The `shotix` command does the same as the app, from a terminal, a script or CI. [Install Shotix](/shotix/getting-started/install/) first if you have not yet.

## Where the command is

- **Homebrew on macOS:** the cask puts `shotix` on your `PATH`.
- **The desktop app:** the command sits next to the app. On macOS it is `/Applications/Shotix.app/Contents/MacOS/shotix`. To call it as `shotix`, link it into a folder on your `PATH`:

  ```bash
  sudo mkdir -p /usr/local/bin
  sudo ln -sf /Applications/Shotix.app/Contents/MacOS/shotix /usr/local/bin/shotix
  ```

- **Command line only:** each [release](https://github.com/NoiXdev/shotix/releases) has a `.tar.gz` archive for Linux and a `.zip` archive for Windows with the `shotix` program alone. Unpack it into a folder on your `PATH`.

Check that it works:

```bash
shotix --version
```

## Examples

```bash
# One page, two sizes, light and dark
shotix https://example.com --sizes 1520x949,390x774 --theme light,dark --out ./shots

# A list of URLs, one per line, as machine-readable events
shotix urls.txt --json

# Settings from a saved preset file
shotix https://example.com --preset my-preset.shotix.json

# Three widths, 900 pixels high, at double pixel density
shotix example.com/pricing --widths 360,768,1280 --dpr 2

# A collection saved in the app, by name
shotix --collection "Website relaunch"
```

Without any URL, `shotix` prints its help.

## URLs and lists

Each argument is a URL or a text file:

- An argument that starts with `http://` or `https://` is a URL.
- Otherwise, an existing file is read as a list: one URL per line. Blank lines and lines starting with `#` are skipped.
- Anything else is a URL, with `https://` in front.

The images are named as in the app: `<host>_<page>_<width>_<theme>.png`. See [Where the images go](/shotix/getting-started/first-screenshots/#where-the-images-go).

## Options

| Option | Default | Meaning |
|---|---|---|
| `--sizes <LIST>` | `1520x949,390x774` | Sizes as `WIDTHxHEIGHT`, separated by commas. |
| `--widths <LIST>` | | Widths instead of `--sizes`, separated by commas. The height comes from `--height`. Cannot be used with `--sizes`. |
| `--height <N>` | `900` | The height for `--widths`. Only with `--widths`. |
| `--dpr <N>` | `1` | Pixel density, any number above 0, such as `2` or `1.5`. See [Pixel density](/shotix/guide/options/#pixel-density). |
| `--theme <LIST>` | `light` | `light`, `dark` or `light,dark`. |
| `--out <DIR>` | `./shots` | The output folder. A relative path starts at the current folder. `~` is your home folder. |
| `--subfolder` | off | Write each run to a subfolder named after the collection and the time. See [Subfolder for each run](/shotix/guide/options/#subfolder-for-each-run). |
| `--no-subfolder` | | No subfolder, even if the preset or collection turns it on. Cannot be used with `--subfolder`. |
| `--mobile` | off | Phone rendering with touch for sizes narrower than 768 pixels. See [Mobile rendering](/shotix/guide/options/#mobile-rendering-touch-below-768-px). |
| `--no-mobile` | | No phone rendering, even if the preset turns it on. |
| `--hide <SEL>` | | Hide elements by CSS selector. Repeat it for more selectors. |
| `--cookie <NAME=VALUE>` | | A cookie to set before loading. Repeat it for more cookies. |
| `--storage-theme-key <KEY>` | | The localStorage key that receives `light` or `dark`. See [the localStorage key](/shotix/guide/options/#localstorage-key-for-the-colour-scheme). |
| `--wait <MS>` | `0` | Extra milliseconds to wait before each image. |
| `--timeout <MS>` | `60000` | How long a page may take to load, in milliseconds. `0` waits as long as it takes. |
| `--collection <FILE\|NAME>` | | A collection file, or the name of a collection saved in the app. |
| `--preset <FILE\|NAME>` | | A preset file, or the name of a preset saved in the app. |
| `--chrome <PATH>` | | The browser to use. See [Browser](#browser). |
| `--json` | | Print every event as one line of JSON. See [JSON events](#json-events). |
| `-h`, `--help` | | Show the help. |
| `-V`, `--version` | | Show the version. |

The command line has its own defaults: one colour scheme (`light`), no phone rendering, no subfolder and `./shots` as the output folder. The app starts with both colour schemes, phone rendering on, a subfolder for each run and `Shotix` in your Pictures folder.

## Collections and presets

`--collection` and `--preset` each take a `.shotix.json` file, as the app [exports](/shotix/guide/collections-and-presets/#export) it, or the name of a collection or preset saved in the app. A value that is an existing file is read as a file; anything else is looked up by name. The command only reads what the app saved, it never changes it.

- `--collection` adds the collection's URLs, before any URLs you pass, and uses its settings. A collection saved in the app brings its output folder too: add `--out` to write somewhere else.
  With a subfolder turned on, the folder is named after this collection, whether you give its name from the app or an exchange file. Without `--collection`, it is named after the time only.
- A preset or collection saved with the subfolder on turns it on for the command line too. Use `--no-subfolder` to switch it off.
- `--preset` uses the preset's settings. With both, the URLs come from the collection and the settings from the preset.
- Options you pass override the settings of both. List options (`--sizes`, `--widths`, `--theme`, `--hide`, `--cookie`) replace a list, they do not add to it.

```bash
# The URLs of a saved collection, with the settings of another preset, in dark only
shotix --collection "Website relaunch" --preset "Example sites" --theme dark
```

A collection's entries are always URLs. Unlike arguments, they are never read as files, so a collection from someone else cannot make `shotix` read files on your computer.

## Browser

`shotix` uses the first of these:

1. the `--chrome` option;
2. the `SHOTIX_CHROME` environment variable;
3. the **Browser** setting of the app, if it is set to **Own browser**;
4. the built-in browser. It is downloaded on first use, about 130 MB, with the progress on the error output. The app and the command share it.

Unlike the app, the command does not fall back to the built-in browser when the path of an own browser is wrong: the run fails.

## Output

Without `--json`, `shotix` prints one line per image on the standard output:

```text
✓ /home/me/shots/example.com_home_1520_light.png
```

Warnings and errors go to the error output:

```text
  ! HTTP 404 for https://example.com/old-page/
✗ https://example.com/slow/ @ 1520 light: Timeout 60000ms exceeded loading https://example.com/slow/
```

A warning still produces an image. An error does not.

## JSON events

With `--json`, every event is one JSON object on its own line on the standard output:

```json
{"type":"start","total":2,"out":"/home/me/shots"}
{"type":"shot","url":"https://example.com/","width":1520,"height":949,"theme":"light","file":"/home/me/shots/example.com_home_1520_light.png","done":0,"total":2}
{"type":"ok","url":"https://example.com/","width":1520,"height":949,"theme":"light","file":"/home/me/shots/example.com_home_1520_light.png","done":1,"total":2}
{"type":"shot","url":"https://example.com/","width":1520,"height":949,"theme":"dark","file":"/home/me/shots/example.com_home_1520_dark.png","done":1,"total":2}
{"type":"ok","url":"https://example.com/","width":1520,"height":949,"theme":"dark","file":"/home/me/shots/example.com_home_1520_dark.png","done":2,"total":2}
{"type":"end","total":2,"done":2,"failed":0,"out":"/home/me/shots","aborted":false}
```

| `type` | When | Fields |
|---|---|---|
| `start` | The run begins, once the browser runs. A run that is cancelled or fails before sends none. | `total` images, the absolute folder `out` the images go to: with the subfolder on, the run's own folder. |
| `browser-download` | While the built-in browser is downloaded. | `received` bytes, `total` bytes or `null`. |
| `shot` | An image is started. | `url`, `width`, `height`, `theme`, `file`, `done` so far, `total`. |
| `ok` | An image is saved. | As `shot`. |
| `warn` | Something to know about an image, such as an HTTP error status. | As `shot`, plus `message`. |
| `error` | An image could not be taken. | As `shot`, plus `message`. |
| `fatal` | The run cannot go on, for example when no browser can be started. | `message`. |
| `end` | The run is over. | `total`, `done` (taken or failed), `failed`, `out` (as in `start`, or the output folder if the run never started), `aborted`. |

Images are taken size by size, and within a size, colour scheme by colour scheme.

## Exit codes

| Code | Meaning |
|---|---|
| `0` | Every image was taken. Warnings do not count as failures. |
| `1` | An image failed, the run was cancelled, an error occurred (such as no browser), or no URL was given. |
| `2` | Invalid arguments, such as a size that is not `WIDTHxHEIGHT`, a cookie without `=`, or a preset file given to `--collection`. |
| `130` | You pressed Ctrl+C twice. |
| `141` | The standard output was closed early, for example by `\| head`. |

Ctrl+C once stops the run after a notice. The images taken so far are kept. Ctrl+C again quits at once.

## Environment variables

| Variable | Meaning |
|---|---|
| `SHOTIX_CHROME` | The path to a browser you installed, used instead of the built-in one. Like `--chrome`, and like **Own browser** in the app. |
| `SHOTIX_HOME` | A folder that replaces the usual places for settings and data. Saved collections and presets are then read from `<folder>/config/library.json`, and the built-in browser lives in `<folder>/data/browser`. |

Both also apply to the app when it is started with them.

## In CI

On a Linux build server, use the `.tar.gz` archive from the [releases page](https://github.com/NoiXdev/shotix/releases). It holds the `shotix` program alone, without the desktop app. An example for GitHub Actions, with the browser kept in the cache between runs:

```yaml
jobs:
  screenshots:
    runs-on: ubuntu-22.04
    env:
      SHOTIX_VERSION: "1.0.0" # the release to use
      SHOTIX_HOME: ${{ github.workspace }}/.shotix
    steps:
      - uses: actions/checkout@v4

      - name: Install shotix
        run: |
          mkdir -p "$HOME/.local/bin"
          curl -fsSL "https://github.com/NoiXdev/shotix/releases/download/v${SHOTIX_VERSION}/shotix-cli-${SHOTIX_VERSION}-x86_64-unknown-linux-gnu.tar.gz" \
            | tar -xz -C "$HOME/.local/bin" shotix
          echo "$HOME/.local/bin" >> "$GITHUB_PATH"

      - uses: actions/cache@v4
        with:
          path: .shotix/data/browser
          key: shotix-browser-${{ env.SHOTIX_VERSION }}

      - run: shotix urls.txt --theme light,dark --out shots

      - uses: actions/upload-artifact@v4
        with:
          name: screenshots
          path: shots
```

The step fails when an image fails, because `shotix` then exits with `1`. With `--json`, a script can read the events instead and decide for itself.

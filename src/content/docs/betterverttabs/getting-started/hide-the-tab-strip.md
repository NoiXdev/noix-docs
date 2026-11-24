---
title: Hide the tab strip
description: Use the userChrome.css from the BetterVertTabs repository to hide Firefox's horizontal tab strip and the sidebar header.
sidebar:
  order: 3
---

An extension can't hide Firefox's own tab strip. A small style sheet in your Firefox profile can. The BetterVertTabs repository has one ready: [`chrome/userChrome.css`](https://github.com/NoiXdev/BetterVertTabs/blob/main/chrome/userChrome.css).

## What it does

- Hides the horizontal tab strip at the top, and Firefox's own vertical tab bar if you turned it on.
- Hides the header of the BetterVertTabs sidebar.
- Blends the sidebar into the window with a dark background and a thin divider.
- On macOS, leaves room for the window buttons next to the toolbar, and lets you drag the window by the toolbar.

## Set it up

1. Open `about:config`, accept the warning, and set `toolkit.legacyUserProfileCustomizations.stylesheets` to **true**.
2. Open `about:support`. Next to **Profile Folder**, click **Open Folder** (**Show in Finder** on a Mac, **Open Directory** on Linux).
3. In the profile folder, create a folder named `chrome` if there isn't one.
4. Download [`userChrome.css`](https://github.com/NoiXdev/BetterVertTabs/blob/main/chrome/userChrome.css) and put it into the `chrome` folder.
5. Restart Firefox.

:::caution
If you already have a `userChrome.css`, don't replace it. Add the contents of ours to the end of yours.
:::

## Undo it

Delete the BetterVertTabs part from `userChrome.css`, or delete the file, and restart Firefox. The tab strip comes back.

## Good to know

- With the tab strip hidden, the sidebar is your only view of your tabs. If you close it, press **Alt+S** to bring it back.
- The style sheet only hides things. It doesn't change your tabs, groups or tiles.

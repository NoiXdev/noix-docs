---
title: Data and privacy
description: Where MacCommander keeps settings, saved shares, passwords and temporary files, and what it sends.
sidebar:
  order: 3
---

MacCommander has no account and no cloud service of its own. Everything it stores stays on your Mac.

## Where things are

| What | Where |
|---|---|
| Settings, favorites, columns and sorting | The app's preferences, domain `dev.noix.MacCommander` |
| Saved network shares | `~/Library/Application Support/MacCommander/shares.json` |
| Share passwords | Your login Keychain, as internet-password items like the Finder's |
| Archive passwords | Memory only, until you quit |
| Files opened from archives | `$TMPDIR/MacCommander Previews`, emptied at launch and quit |
| Window folders and pane layout | macOS window restoration |

`shares.json` never contains passwords. If it can't be read, MacCommander moves it aside as `shares.json.corrupt-<time>`, tells you at launch and doesn't write to it for the rest of the session, so nothing is lost.

## Permissions

| Permission | Needed for | Required? |
|---|---|---|
| Full Disk Access | Protected folders such as Mail, Messages or Safari data | No. See [First steps](/maccommander/getting-started/first-steps/#full-disk-access). |

**Open in Terminal** and the global hotkey need no extra permission.

## Network connections

MacCommander connects to the servers of the network shares you add. To check whether a server is reachable, it opens a short connection to the share's port, and it looks up bare server names on your local network. Converting, previewing and searching happen on your Mac. There is no telemetry.

The update check asks GitHub for the latest release of MacCommander: at launch at most once a day, and when you choose **Check for Updates…**. The request goes to `api.github.com` and carries only the app's version number. No account, no cookies and nothing about your files are sent. Turn it off with **Settings → General → Check for updates automatically**; the menu item still works.

The Markdown preview loads images from `https` addresses that a Markdown file links to.

## Reset

To start over, quit MacCommander and delete:

```bash
defaults delete dev.noix.MacCommander
rm -r ~/Library/Application\ Support/MacCommander
```

Saved passwords stay in the Keychain. Remove them in the **Keychain Access** or **Passwords** app if you want them gone. If you turned on “Show in Finder”, turn it off in Settings first.

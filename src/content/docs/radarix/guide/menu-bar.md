---
title: Menu bar
description: The menu bar icon with its count and the popover for a quick look at what is new.
sidebar:
  order: 4
---

Radarix puts an icon in the menu bar while it runs. Next to it is the number of new and updated items across all watched repositories. With nothing waiting, there is no number. Showing the count never marks anything as seen.

A `!` after the count means GitHub no longer accepts the sign-in of an account. If that is true for every account, only the `!` shows. See [Accounts](/radarix/guide/accounts/#sign-in-again).

## The popover

Click the icon to open the popover.

- The header shows the counts, for example "5 new · 2 updated", and when the data was last synced. The refresh button next to it syncs now.
- Notices appear below the header: **Sign in to GitHub**, **Sign in again**, "Can't reach GitHub. Showing saved data." or the rate limit.
- The list shows the 10 newest new and updated items. Click one to open it on GitHub. That marks it as seen.
- If there is nothing to show, it says "Nothing new."

The footer has:

- **Mark all as seen**
- **Open Radarix**
- **Settings…**
- **Quit Radarix**

When a newer version of Radarix is known, the last line says "Version X is available – View release". See [Updates](/radarix/guide/updates/).

Items from bots count in the number and the list, unless you set **Bot items** to **Hidden**.

## Open at login

Turn on **Open at login** in **Settings → General** to start Radarix with your Mac. A launch at login opens no window. Only the menu bar icon appears.

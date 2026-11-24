---
title: Widget
description: Add the Radarix desktop widget in three sizes and choose what it shows.
sidebar:
  order: 6
---

The widget shows what is waiting for you on the desktop or in Notification Center. It never marks anything as seen.

## Add the widget

Open the widget gallery in macOS, find **Radarix** and add it. There are three sizes.

| Size | Shows |
|---|---|
| **Small** | The new and updated counts and the busiest repository. |
| **Medium** | The counts, the scope and the 4 newest items. |
| **Large** | The counts, up to 4 repositories with their counts, and the 5 newest items. |

## Choose what it shows

Edit the widget and pick **Show**:

- **All repositories** (the default),
- one owner, or
- one repository.

The list comes from the last sync. If your choice is no longer watched, the widget shows all repositories.

## Click through

Clicking an item opens Radarix on that item. Selecting it there marks it as seen. In the large widget, clicking a repository opens that repository in Radarix. Clicking the small widget opens its busiest repository. Anywhere else, a click opens the main window.

## Freshness

The widget reads what Radarix last synced. It does not use the network. After each sync it updates. It also shows:

- "Waiting for the first sync." before the first sync is done.
- "Updated 5 minutes ago" while the data is fresh.
- "Not updated since …. Open Radarix." when Radarix has not synced for 2 hours, for example because it is not running.
- "<login>: sign in again", or "N accounts need sign-in".
- "Sign in again in Radarix." or "Open Radarix to sign in." when no data can be shown.

See [Troubleshooting](/radarix/reference/troubleshooting/#the-widget-is-empty) if it stays empty.

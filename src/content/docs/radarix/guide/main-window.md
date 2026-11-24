---
title: Main window
description: The full list of new and updated items, with two layouts, filters, a detail pane and what counts as seen.
sidebar:
  order: 3
---

The main window shows every open pull request and issue in your watched repositories. Items are sorted by the time of their last update, newest first.

Open it from the menu bar popover with **Open Radarix**. Closing it leaves Radarix running in the menu bar.

## Layouts

Choose the layout in **Settings → General → Layout**.

- **Sidebar**: the sidebar has **All** at the top and your repositories below, grouped by owner. With more than one account, they are grouped by account first. Each entry shows its count of new and updated items. The list is in the middle and the detail pane on the right.
- **Single list**: one list grouped by repository, with an inspector you can show or hide.

## Reading a row

A row shows a dot, the kind, the title, the repository, the number, and the time of the last update.

- A **blue** dot is new. An **amber** dot is updated. Seen items have no dot.
- The icon tells a pull request from an issue. Its color is the status: green open, purple merged, red closed. A draft is grey and says **Draft**.
- An updated item shows how many new comments it has.
- Items opened by a bot carry a badge with the bot's name.

## Filters

The chips above the list combine. The chips in one group match any of them. The groups must all match.

| Group | Chips |
|---|---|
| Attention | **New**, **Updated** |
| Assignment | **Unassigned**, **Assigned to me**, **Review requested** |
| Kind | **Pull requests**, **Issues** |

**New** and **Updated** are on at the start. With both off, the list also shows seen items that are still listed. A **Bots** chip appears when bot items are set to **Own group**. See [Settings](/radarix/reference/settings/).

## Detail pane

Select an item to see its status, author, labels, assignees, requested reviewers, when it was updated and the start of its description. **Open on GitHub** opens it in your browser.

## What counts as seen

Showing an item never marks it. An item becomes seen when you:

- select it in the list,
- open it on GitHub from the main window, the popover or a notification,
- choose **Mark as seen** in its context menu, or
- mark its repository as seen, or choose **Mark all as seen**.

**Mark as unseen** in the context menu undoes it for one item. Right-click a repository in the sidebar for **Mark repository as seen** and **Open on GitHub**.

Closed and merged items leave the list once they are seen. A new or updated item that was closed before you saw it stays until you do.

## Refresh and shortcuts

The **Refresh** button in the toolbar syncs now. The View menu has:

- **Refresh**: ⌘R
- **Mark all as seen**: ⇧⌘K

## Messages above the list

Radarix shows a banner when something needs you, such as **Sign in again**, "Can't reach GitHub. Showing saved data." or "GitHub's rate limit is reached." When Radarix cannot update a repository, a banner says how many. Hover it for the details. Radarix keeps showing the last data it has.

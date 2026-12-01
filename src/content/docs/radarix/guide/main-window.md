---
title: Main window
description: The full list of new and updated items, with two layouts, filters, a detail pane and what counts as seen.
sidebar:
  order: 3
---

The main window shows every open pull request and issue in your watched repositories. Items are sorted by the time of their last update, newest first.

Open it from the menu bar popover with **Open Radarix**. Closing it leaves Radarix running in the menu bar. Only one Radarix runs per user. If you start a second copy, the running one comes to the front and the second copy quits. Clicking the Dock icon also brings the main window to the front, or opens it if none is open.

## Layouts

Choose the layout in **Settings → General → Layout**.

- **Sidebar**: the sidebar has **All** at the top and your repositories below, grouped by owner. With more than one account, they are grouped by account first. Each entry shows its badges, see [Badges](#badges). The list is in the middle and the detail pane on the right.
- **Single list**: one list grouped by repository, with an inspector you can show or hide.

## Reading a row

A row shows a dot, the kind, the title, the repository, the number, and the time of the last update.

- A **blue** dot is new. An **amber** dot is updated. Seen items have no dot.
- The icon tells a pull request from an issue. Its color is the status: green open, purple merged, red closed. A draft is grey and says **Draft**.
- An updated item shows how many new comments it has.
- Items opened by a bot carry a badge with the bot's name.

## Badges

Sidebar entries and repository headers in the list show up to two badges.

- One badge counts pull requests. One counts issues. A kind with nothing new or updated has no badge.
- Each badge has a dot. The dot is **blue** when something of that kind is new. It is **amber** when items are only updated.

## Group by repository

With **All** selected in the sidebar layout, the toolbar has a **Group by repository** toggle. Turn it on to list the items in one section per repository. Each section header shows the repository's badges. The toggle is not shown when a repository is selected. Radarix remembers the setting.

## Filters

The chips above the list combine. Radarix keeps them when you quit and open it again. The chips in one group match any of them. The groups must all match.

| Group | Chips |
|---|---|
| Attention | **New**, **Updated** |
| Assignment | **Unassigned**, **Assigned to me**, **Review requested** |
| Kind | **Pull requests**, **Issues** |

**New** and **Updated** are on at the start. With both off, the list also shows seen items that are still listed. A **Bots** chip appears when bot items are set to **Own group**. It shows only items created by bots, and Radarix keeps it too. See [Settings](/radarix/reference/settings/).

## Detail pane

Select an item to see its status, author, labels, assignees, requested reviewers and when it was updated. In the single list layout, this is the inspector.

- **Show description** opens the description in its own window. With **Show description** set to **In the sidebar**, the description is shown in the pane instead, and the button reads **Open in window**. See [Settings](/radarix/reference/settings/#general).
- **Open on GitHub** opens the item in your browser.
- **Assign to me** or **Unassign me**: see [Assign yourself](#assign-yourself).

## Assign yourself

Radarix can assign an item to you on GitHub, or remove you again.

- The button reads **Assign to me**. If you are already an assignee, it reads **Unassign me**.
- It is in the detail pane, in the description window and in the item's context menu. In the context menu, it is offered when one item is selected.
- It uses the account that owns the repository in Radarix. See [Accounts](/radarix/guide/accounts/#which-account-watches-a-repository). Radarix does not show the button if no account owns the repository.
- The list changes only after GitHub has accepted the request. While it runs, the button is disabled. Assigning does not change whether the item is new, updated or seen.
- If it fails, Radarix shows the reason next to the button. A failure from the context menu is shown in an alert in the main window.

Assigning needs write access. See [Troubleshooting](/radarix/reference/troubleshooting/#this-sign-in-cant-assign).

## Description window

Select an item and press Space, or choose **Show Description** in its context menu, to open the description window. Press Escape to close it. The window shows the repository, number, status and title, and has an **Open on GitHub** button. Opening the window marks the item as seen.

Radarix loads the description from GitHub each time the window opens. While it loads, the window shows the start of the text. Links in the description open in your browser.

If Radarix cannot load it, for example when you are offline, the window shows the start of the text and "Couldn't load the description." Choose **Try again** to load it once more. An item without a description shows "No description."

A double click on a row still opens the item on GitHub.

## What counts as seen

Showing an item never marks it. An item becomes seen when you:

- select it in the list,
- open it on GitHub from the main window, the popover or a notification,
- choose **Mark as seen** in its context menu, or
- mark its repository as seen, or choose **Mark all as seen**.

**Mark as unseen** in the context menu undoes it for one item. Right-click a repository in the sidebar for **Mark repository as seen**, **Refresh repository**, **Repository Info…** and **Open on GitHub**. See [Repository info](/radarix/guide/repository-info/).

Closed and merged items leave the list once they are seen. A new or updated item that was closed before you saw it stays until you do.

## Refresh and shortcuts

The **Refresh** button in the toolbar syncs now. The View menu has:

- **Refresh**: ⌘R
- **Mark all as seen**: ⇧⌘K

### Refresh one repository

Right-click a repository and choose **Refresh repository** to sync only that repository. You find it in the sidebar and on the section headers of the grouped list. A small progress indicator shows while it syncs, and the entry is disabled until it is done. **Repository Info…** is in the same menu. The **Window** menu has **Repository Overview** (⇧⌘O), a table of all watched repositories.

## Messages above the list

Radarix shows a banner when something needs you, such as **Sign in again**, "Can't reach GitHub. Showing saved data." or "GitHub's rate limit is reached." When Radarix cannot update a repository, a banner says how many. Hover it for the details. Radarix keeps showing the last data it has.

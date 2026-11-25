---
title: Repository info
description: See how a watched repository is doing, with its numbers now and for the last 7, 30 or 90 days, and compare all watched repositories in one table.
sidebar:
  order: 3.5
---

Radarix can show how a watched repository is doing: stars, forks, open work and recent activity. There is one window per repository and one table for all of them.

## Repository info window

Right-click a repository and choose **Repository Info…**. You find it in the sidebar and on the section headers of the grouped list. See [Main window](/radarix/guide/main-window/). The window title is `owner/name`.

The header shows the description, the language, the licence and the topics. **Open on GitHub** opens the repository in your browser.

### Now

- Stars, forks and watchers.
- Open issues and open pull requests.
- The latest release, with its tag and how long ago it was published, or **No release**.

### In the last period

Choose **7 days**, **30 days** or **90 days**. The default is 30 days. Radarix remembers the choice for the whole app.

- New stars and new forks.
- Opened issues and opened pull requests.
- Merged pull requests.

Stars and forks above 500 in a period show **500+**. Watchers have no "new" count, because GitHub keeps no dates for watching. New stars show "—" when GitHub does not show your sign-in who starred the repository, which happens for repositories you cannot administer.

### Loading

Radarix loads the numbers from GitHub each time the window opens and each time you change the period. It uses the account that watches the repository. See [Accounts](/radarix/guide/accounts/#which-account-watches-a-repository).

- While it loads, the window shows the last known stars, forks and open issues and pull requests.
- If loading fails, the window keeps what it shows and offers **Try again**.
- A private repository needs the read access of the sign-in. Without it, the window says "This repository can't be read with this sign-in."

## Repository overview

Choose **Window → Repository Overview** or press ⇧⌘O. The window lists all watched repositories in the order of the sidebar.

| Column | Shows |
|---|---|
| **Repository** | `owner/name` |
| **Stars** | Number of stars |
| **Forks** | Number of forks |
| **Open issues & PRs** | GitHub's combined number of open issues and open pull requests |
| **Last push** | When the repository last received a push |

- Click a column header to sort by it.
- A repository without numbers yet shows "—".
- **Forks** is GitHub's total. **New forks** in the info window counts direct forks only, so the two can differ.
- Double-click a row, or press Return, to open its info window.
- The context menu has **Repository Info…** and **Open on GitHub**.

The numbers arrive with each regular refresh and cost no extra requests. The overview is empty until the first refresh has finished.

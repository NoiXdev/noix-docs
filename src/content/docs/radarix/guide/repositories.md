---
title: Repositories
description: Choose which repositories Radarix watches, per owner, with notifications per repository.
sidebar:
  order: 2
---

Open **Settings → Repositories**. Radarix lists your own account and every organization you belong to. With more than one account, each account has its own section.

## Modes per owner

For each owner, pick one mode:

| Mode | What it does |
|---|---|
| **Off** | Nothing from this owner is watched. This is the starting point for every owner. |
| **All** | Every repository of the owner. New repositories are watched automatically. Forks are not included. Uncheck a repository to exclude it. |
| **Only selected** | Only the repositories you tick. |

Use **Search repositories** to find a repository by name. Each repository shows a lock when it is private, and **Fork** or **Archived** when it is one.

## Archived repositories

Archived repositories are hidden. Turn on **Show archived repositories** to list them and to include them in **All**.

## Notifications per repository

A watched repository has a bell. Turn it off to stop notifications for that repository. It is on by default. See [Notifications](/radarix/guide/notifications/).

## Refresh one repository

Right-click a repository in the main window and choose **Refresh repository** to sync only that one. See [Main window](/radarix/guide/main-window/#refresh-one-repository).

## When a repository is first watched

Radarix treats everything that exists in it as seen. Only items created after that are new. The list still shows all open items.

## Missing repositories

If an organization restricts access, Radarix shows "This organization restricts access. Some repositories may be missing." and a **Grant access on GitHub** link. For an organization with a GitHub sign-in, the link **Missing repositories? Grant access on GitHub** is always there. See [Troubleshooting](/radarix/reference/troubleshooting/).

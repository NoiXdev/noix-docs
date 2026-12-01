---
title: Notifications
description: Which items send a notification, how many at once, and what a click does.
sidebar:
  order: 5
---

Radarix sends a macOS notification for each **new** item in a repository whose bell is on. Radarix asks macOS for permission after its first sync.

## What notifies

- **New items.** On by default.
- **Updated items.** Off by default. Turn on **Notify about updated items** in **Settings → General**.
- **Bot items.** Off by default. Turn on **Notify about bot items**. With **Bot items** set to **Hidden**, bots never notify.
- **First sync.** Adding a repository never notifies for what already exists.

Notifications are on for every watched repository at first. Turn the bell off per repository in **Settings → Repositories**.

## What a notification says

An item notification shows the repository, then "New pull request", "New issue", "Updated pull request" or "Updated issue", then the title. With more than one account, the subtitle starts with the account's login.

If one repository has more than 3 items in a single sync, Radarix posts one summary for it instead, such as "2 new items · 1 updated items".

## What a click does

Clicking an item notification opens the item on GitHub and marks it as seen. Clicking a summary opens the repository in Radarix. A banner appearing does not mark anything as seen.

## If notifications are off

If macOS has notifications turned off for Radarix, **Settings → General** says so and offers **Open Notifications**.

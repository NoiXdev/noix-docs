---
title: Sign in
description: Sign in to GitHub from Radarix, or use a personal access token, and choose the repositories to watch.
sidebar:
  order: 3
---

Radarix needs a GitHub account to see your repositories. There are two ways to sign in.

## Sign in with GitHub

1. Open **Settings → Accounts** and choose **Sign in with GitHub**. In the main window, **Sign in** takes you there.
2. Radarix shows a short code. Choose **Copy**, then **Open GitHub**.
3. Enter the code on GitHub and confirm. Radarix waits for you: it says "Waiting for you to confirm on GitHub…".
4. Radarix adds the account and syncs it. The window closes when that is done.

This is the easiest way. The sign-in asks GitHub for the `repo` and `read:org` scopes. GitHub's OAuth apps have no read-only version of `repo`. Radarix reads, and changes only what you ask for: assigning an item to yourself or removing yourself.

If the code expires, start the sign-in again.

## Use a personal access token

Use a token if your organization blocks third-party OAuth apps, or if you prefer to manage the token yourself.

1. Create a token on GitHub.
   - **Classic token:** the `repo` and `read:org` scopes.
   - **Fine-grained token:** read access to metadata, and read and write access to issues and pull requests. Write access is needed only for assigning. A fine-grained token covers one owner only. See [Troubleshooting](/radarix/reference/troubleshooting/#a-fine-grained-token-shows-only-one-owner).
2. In **Settings → Accounts**, open **Advanced**.
3. Paste the token into **Personal access token** and choose **Use token**.

Radarix stores the token in the macOS Keychain.

## Choose repositories

Right after sign-in, no repository is watched. In **Settings → Repositories**, choose what to watch for each owner. See [Repositories](/radarix/guide/repositories/).

The first sync of a repository is its baseline. Everything that exists is already seen. Only items created after that are new.

## Next steps

- [Accounts](/radarix/guide/accounts/): more than one account, sign in again, remove.
- [Repositories](/radarix/guide/repositories/): the three modes per owner.

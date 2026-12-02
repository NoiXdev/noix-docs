---
title: Accounts
description: Add several GitHub accounts, see their state, sign in again and remove an account.
sidebar:
  order: 1
---

Open **Settings → Accounts**. Radarix can watch several accounts at once, for example a private and a work account. A repository that more than one account can see is shown once.

## Add an account

Choose **Add account…**. The sheet offers **Sign in with GitHub** and, under **Advanced**, a personal access token. Both work as in [Sign in](/radarix/getting-started/sign-in/).

The sign-in picks up whichever GitHub account is signed in on github.com in your browser. The sheet reminds you: "Make sure the right account is signed in on github.com." To add a different account, sign in to it on github.com first, or use a token of that account.

If you land on an account that is already added, Radarix does not add it twice. If that account was waiting for a new sign-in, this renews it and the sheet closes. Otherwise it stays open. It says "<login> is already added. To add another account, sign in to it on github.com first, or use a token of that account."

## What each account shows

For every account, the Accounts tab shows:

- **Account**: the GitHub login.
- **Signed in with**: **GitHub sign-in** or **Personal access token**.
- **Rate limit**: what is left of GitHub's limit and when it resets.
- **Last sync**: when the account last synced.

Radarix names an account in banners and notifications only when you have more than one.

## Which account watches a repository

If two accounts can see the same repository, the account added first syncs it. In **Settings → Repositories** the other account shows "Watched via <login>" and cannot change that repository.

## Assigning

**Assign to me** and **Unassign me** use the account that watches the repository. A fine-grained token needs write access to issues and pull requests. See [Main window](/radarix/guide/main-window/#assign-yourself).

## Sign in again

If GitHub no longer accepts a sign-in, for example because the token was revoked or expired, Radarix does not sign you out. It keeps your settings and what you have seen, pauses that account, and shows **Sign in again** in the main window, the menu bar popover and the Accounts tab. The menu bar icon shows a `!`.

Radarix checks with GitHub once more before it does this, so a single rejected request does not pause an account. If the Keychain is locked when Radarix starts, Radarix reads it again at the next update and continues on its own.

A **GitHub sign-in** whose token expires is renewed by Radarix on its own. This works as long as Radarix runs and reaches GitHub at least once every six months. After updating from 1.3.1 or earlier, you may have to sign in one more time, because those versions did not keep what a renewal needs. A personal access token is not renewed: when it expires, create a new one.

Choose **Sign in again** and sign in to the same account. Everything continues where it was.

## Remove an account

Choose **Remove** under the account. Radarix deletes its token from the Keychain and stops syncing it. The account's settings and seen state stay on your Mac, so adding the same account again continues where you left off. Another account that can see the same repositories may take them over.

## Reset all data

**Reset all data…** removes your sign-ins, your watched repositories and what you have seen from this Mac. Radarix asks you to confirm.

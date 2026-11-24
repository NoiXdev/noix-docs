---
title: Troubleshooting
description: Fix missing organization repositories, token problems, assigning that fails, sign-in again, an empty widget and an account that cannot be added.
sidebar:
  order: 2
---

## An organization's repositories are missing

Radarix may say "This organization restricts access. Some repositories may be missing." Two things can cause this.

**The organization restricts OAuth apps, or requires SSO.**

- If you signed in with GitHub, choose **Grant access on GitHub** (or **Missing repositories? Grant access on GitHub**) in **Settings → Repositories**. Approve Radarix for the organization. An organization owner may have to approve the app first.
- If the organization uses SAML single sign-on, authorize the token or the app for it on GitHub.
- If the organization blocks third-party OAuth apps, use a [personal access token](/radarix/getting-started/sign-in/#use-a-personal-access-token) instead.

**A classic token is missing `read:org`.** The token needs both `repo` and `read:org`. Without `read:org`, Radarix cannot list your organizations. Create a token with both scopes and add the account again.

## A fine-grained token shows only one owner

A fine-grained token covers one owner only: your own account or one organization. To watch several owners, use a classic token, sign in with GitHub, or add one account per token. Give the token read access to metadata, and read and write access to issues and pull requests.

## This sign-in can't assign

"This sign-in can't assign. A fine-grained token needs write access to issues and pull requests." means GitHub refused the change or did not apply it. Edit the token on GitHub and give it read and write access to issues and pull requests. Reading keeps working without that.

The account also needs write access to the repository. Without it, GitHub drops the assignee silently, for classic tokens too. Ask the owner of the repository for write access, or assign from github.com.

## Sign in again

"GitHub no longer accepts the sign-in for <login>. Sign in again to continue syncing." means the token was revoked, has expired or lost a permission. Radarix keeps everything and pauses that account.

Choose **Sign in again**, in the main window or in **Settings → Accounts**, and sign in to the same account. For a token account, paste a new token. Your repositories and seen items are still there afterwards.

## The widget is empty

- "Open Radarix to sign in." Sign in to Radarix first.
- "Sign in again in Radarix." Sign in again, as above.
- "Waiting for the first sync." Wait for the first sync, or choose **Refresh** in Radarix.
- "Not updated since …" Radarix has not synced for 2 hours. Open Radarix and keep it running.
- "Nothing new." Nothing is new or updated in the chosen scope. Check that you have watched repositories and that **Show** is not set to something narrow.

The widget reads what Radarix last synced. It does not use the network.

## Adding an account lands on one I already added

Radarix says "<login> is already added." because the GitHub sign-in used the account that is signed in on github.com. Sign in to the other account on github.com in your browser first, then add the account again. Or use a personal access token of that account.

## "Sign in with GitHub" is not available

"Sign-in with GitHub is not set up in this build." Use a personal access token under **Advanced**. Builds from the releases page support the GitHub sign-in.

## Notifications do not show

Check the bell of the repository in **Settings → Repositories**. Check that macOS allows notifications for Radarix. **Settings → General** shows a notice and **Open Notifications** if it does not. By default, only new items from people notify. See [Notifications](/radarix/guide/notifications/).

## Rate limit

"GitHub's rate limit is reached. Radarix syncs again after …" Radarix waits and keeps the last data. Choose a longer interval in **Settings → General → Refresh every** if it happens often.

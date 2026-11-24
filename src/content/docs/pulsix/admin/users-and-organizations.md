---
title: Users and organizations
description: See every account and organization on the installation, help someone who is locked out, and create organizations.
sidebar:
  order: 4.5
---

Accounts and organizations belong to the whole installation, not to one
organization, so they are managed by **instance administrators**. The pages
below are in the *Instance* group of the settings navigation, which only
instance administrators see. They are reached from inside any organization you
belong to, but they always show the whole installation.

## Users

*Settings → Instance → Users* lists every account on the installation. Search by
name or e-mail address; the list loads more as you ask for it. Each row shows:

- the name and e-mail address, with an *instance admin* badge for instance
  administrators;
- the account's state:

  | State | Meaning |
  |---|---|
  | **Active** | The account can sign in. |
  | **Deactivated** | The account cannot sign in. |
  | **Must change password** | An administrator set a temporary password that the person has not replaced yet. |
  | **No second factor** | The account has no second factor yet, for example after its second factor was reset. The person sets one up at the next sign-in. |
  | **Invite pending** | The account was created by an invitation that was never accepted. It has no password yet. |

- how many organizations the account belongs to;
- when the account last signed in, or *never*. A sign-in counts once the second
  factor is confirmed, or with a passkey.

## The account page

Click a row to open the account. The left column shows the name, e-mail address,
state, whether the account is an instance administrator, when it was created and
when it last signed in. The page has three sections:

- **Organizations**: every organization the account belongs to, with its role
  there. Where you are a member yourself, a link opens the account's member page
  in that organization. Roles are changed on that member page, not here; see
  [Team and roles](/pulsix/user/team-and-roles/#the-member-page).
- **Sign-in**: whether an authenticator app is set up, how many passkeys and
  recovery codes are left, and how many sessions are active.
- **Actions**: what you can do for the person, described below.

The *Sign-in* and *Actions* sections also appear on an organization's member
page when an instance administrator opens it, so you do not have to go through
*Users* when you are already looking at the member.

## Account actions

| Action | What it does |
|---|---|
| **Send password reset link** | E-mails the person a link to choose a new password. The link works once and expires after 60 minutes. The current password keeps working until the link is used. Only available when [outgoing mail](/pulsix/admin/configuration/mail/) is configured; otherwise the button is disabled and says why. |
| **Set temporary password** | Generates a new password and shows it to you once. The person must replace it at the next sign-in. It expires after 24 hours, every session of the account ends, and every reset link sent before stops working. Until the person has replaced it, *Forgot password?* sends them no link; you can still send one yourself. |
| **Reset second factor** | Removes the authenticator app, the recovery codes, every passkey and the lock PIN of the account, ends every session, and makes every reset link sent before stop working. Until the person has set up a new second factor, *Forgot password?* sends them no link; you can still send one yourself. At the next sign-in the person enters the password and must then set up a new second factor. |
| **End all sessions** | Signs the account out everywhere. API tokens keep working; they are managed per organization under *Settings → Organization → API tokens*. |
| **Deactivate account** | The person can no longer sign in. Every session ends and every API token of the account is revoked. The last active instance administrator cannot be deactivated. |
| **Reactivate account** | The person can sign in again. Tokens that were revoked when the account was deactivated stay revoked. An account whose invitation is still open can be reactivated too; the invitation can then be accepted again. While the invitation is open, reactivation is the only action offered. |

Every action:

- is confirmed in a dialog that says what will happen;
- asks you to confirm your own second factor first if you have not done so in
  the last few minutes (*Confirm it is you*), so that a screen left unattended
  is not enough to take over someone else's account;
- is not available on your own account. Change your own password and second
  factor on *Account → Security*; see
  [Account and security](/pulsix/user/account-and-security/);
- is recorded with you as the one who did it. The record belongs to the
  installation, not to an organization, so it does not appear in an
  organization's activity feed.

When the account is active and outgoing mail is configured, the person gets a
short e-mail saying what was done: a reset link, a temporary password, a reset
second factor or a deactivation. The e-mail never contains the temporary
password. Sending it is best-effort: if it fails, the action still stands and the
result tells you that the e-mail could not be sent. Setting a temporary password
can take a moment while that e-mail goes out.

An account whose invitation is still pending has no password, so the only action
for it is **Deactivate account**. No reset link or temporary password is ever
given to an account whose owner never accepted the invitation.

### Getting someone back in

- **They forgot the password and mail is configured:** they can use *Forgot
  password?* on the sign-in page themselves, as long as the account has a second
  factor (an authenticator app or a passkey). If it has none, the page sends nothing
  and answers as for an unknown address, so you send them a reset link or set a
  temporary password instead.
- **They forgot the password and there is no mail:** set a temporary password and
  pass it on by a separate channel — not in the same message as the account name.
  The dialog shows the password only this once and offers to copy it.
- **They lost their second factor and their recovery codes:** reset the second
  factor. Until they set up a new one, anyone who knows the password can set one up
  for the account; *Forgot password?* sends no link in the meantime, so reading the
  person's mail is not enough. If you are not certain the password is safe, also set
  a temporary password, so that only the person you hand it to can sign in. An older
  reset link does not get around that either: both actions make earlier links stop
  working, and no new link is sent until the temporary password has been replaced. The person signs in with the temporary password, sets up a new
  second factor, and then chooses their own password.

None of these signs anyone in without a second factor: after a reset link or a
temporary password the person still confirms their second factor, and after a
reset second factor they must set up a new one before they can do anything else.

## Organizations

*Settings → Instance → Organizations* lists every organization on the
installation with its slug, its number of members (deactivated accounts are
not counted) and when it was created. Organizations you are not a member of are
listed, marked *not a member*, but you cannot open them: being an instance
administrator does not give you access to an organization's data.

### Creating an organization

Only instance administrators can create organizations. Use **New organization**
on the *Organizations* page or at the end of the organization switcher at the
top of the organization's sidebar (your personal settings have no switcher). Enter a name and a slug. The slug is part of every address
(`/o/<slug>/…`) and API token scope of the organization and cannot be changed
later; the name can, under *Settings → Organization → General*. You become the
owner of the new organization, and the interface switches to it. Then invite its
members; see [Team and roles](/pulsix/user/team-and-roles/#inviting-members).

Every member can create personal API tokens for the organizations they belong to; turn
that off for an organization with *Allow personal tokens* under *Settings →
Organization → General*, and revoke or unblock a member's tokens on the organization's
*API tokens* page. See [Personal tokens](/pulsix/user/account-and-security/#personal-tokens).

Other accounts do not see the *New organization* entry, and creating an
organization through the API is refused for them as well.

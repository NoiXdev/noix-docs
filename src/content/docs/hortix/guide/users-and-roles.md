---
title: Users and roles
description: Set up the first admin, the admin and viewer roles, password rules, sessions, two-factor sign-in, users from the config file and the audit log.
sidebar:
  order: 9
---

The hub's web interface has its own users. There are no accounts to create anywhere else.

## The first admin

On its first start, with no users, the hub writes a **setup token** to its log. Open `/setup`, enter the token and choose a user name and password. That creates the first admin. The token only works while there are no users. After that `/setup` redirects to the sign-in page.

```sh
docker compose logs hortix | grep setup_token
```

Instead of the setup page, you can declare an admin in the [config file](/hortix/guide/config-as-code/#users-from-the-file).

## Roles

| Role | Can |
|---|---|
| **Admin** | Everything: create and change targets, policies, credentials, channels and users, assign policies, run jobs, restore, add and revoke hosts, create enrollment tokens, show the hub private key, reload the config and read the audit log. |
| **Viewer** | Look: overview, hosts, jobs, runs, archives, restores, targets, policies, credentials (not their passwords), channels, the recipients on **Encryption key** and their own account. Nothing can be changed, and the audit log and tokens are not visible. |

There is no role in between. Give people the viewer role by default and admin only to those who run backups. The last enabled admin cannot be demoted, disabled or deleted.

## Users

On **Users**, an admin creates users, changes their role or password, disables, enables and deletes them.

- A user name is 1 to 64 characters of letters, digits, `.`, `_`, `@` and `-`. Names are unique regardless of case.
- A password has at least 10 characters. Hortix stores only a salted hash of it.
- Changing a password, role or status signs the user out everywhere. This includes you, when you change your own account.
- **Disable** blocks sign-in and ends the sessions. **Delete** removes the user and the sessions. The audit log keeps the entries.

Users declared in the config file are marked **Managed by config**. Their name, role and password follow the file. Remove one from the file and the user is disabled.

## Sessions

A session lasts 12 hours after its last use and is renewed while you work. Signing out ends it. The session cookie is `HttpOnly`, and `Secure` when the hub knows it is served over HTTPS (`hub.public_url` starts with `https://`). See [Installation](/hortix/getting-started/installation/#web-address-and-tls).

## Two-factor sign-in

Each user can turn on two-factor authentication under **Account**: scan the QR code with an authenticator app (or enter the secret by hand), then confirm with your password and the current six-digit code. After that, signing in asks for the password and then the code. Turning it on or off signs your other sessions out.

- A code can be used once.
- After five wrong codes in a row, code entry locks for one minute, and the lock doubles with each further wrong code, up to one hour. A correct code clears it.
- The secret is stored sealed under the hub's `HORTIX_SECRET_KEY`.

If a user lost their authenticator, an admin chooses **Reset two-factor** for them on **Users**. If **no** admin can sign in any more, run this on the hub's host:

```sh
docker compose exec hortix hortix user reset-totp <username>
```

It turns off two-factor for that user and ends their sessions.

## Changing your own account

**Account** shows your name and role, lets you pick the interface language (English or German, stored in the browser), change your password and set up two-factor sign-in. A user from the config file cannot change the password here.

## The audit log

**Audit** (admins only) lists what was changed, by whom and when: sign-ins and failed sign-ins, user changes, targets, policies, credentials, channels, enrollment tokens, hosts renamed or revoked, jobs run by hand, restores started, config reloads and the display of the hub private key. Changes made from the config file are recorded with the actor `config`, and the command line with `cli`.

Entries never contain passwords, tokens or keys.

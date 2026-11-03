---
title: Account and security
description: Passwords, authenticator apps, passkeys, recovery codes and API tokens.
sidebar:
  order: 9
---

## Second factor

Every account needs at least one second factor. Under *Account → Security*:

- **Authenticator app**: scan the QR code with any TOTP app, confirm with a code,
  and store the eight recovery codes shown once.
- **Passkeys**: register a passkey (platform authenticator, security key or password
  manager). Passkeys log you in without a password and count as a completed second
  factor. You can register several and name them.

Lost your authenticator? Use a recovery code at the second-factor prompt, then
re-enrol. Without recovery codes an administrator has to reset your second factor.

After five wrong codes in a row (authenticator or recovery codes count alike) your
account's second factor is locked for a minute; every further wrong code doubles the
wait, up to one hour. While it is locked even the right code is refused, and the
sign-in page asks you to wait. The first correct code afterwards resets the count.
Signing in with a passkey is not affected.

## Language

The *Language* card on *Account → Security* sets the language of the interface for
your account. The choices are *Instance default* (the language the administrators
chose for the installation), *English* and *Deutsch*. The choice is stored with your
account, so it follows you to every browser and device, and it applies as soon as
you select it. Dates and numbers are formatted the way that language expects.

Messages that come from the server, such as error texts, e-mails and chat
notifications, and this documentation are in English whatever you choose.

## Sessions

Sessions last 12 hours. *Log out everywhere* ends all sessions of your account.

## API tokens

Tokens are created per organization under *Settings → API tokens* with a name, a
maximum role and an optional expiry. The token value is shown once. Use it as
`Authorization: Bearer <token>`. See the [API reference](/pulsix/reference/api/).

A token cannot create credentials of its own: creating tokens, creating worker and
agent enrollment tokens, inviting members, changing a member's role and removing a
member all need you signed in, whatever the token's role. A token can still list members and pending invitations.

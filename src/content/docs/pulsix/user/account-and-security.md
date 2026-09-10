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

## Sessions

Sessions last 12 hours. *Log out everywhere* ends all sessions of your account.

## API tokens

Tokens are created per organization under *Settings → API tokens* with a name, a
maximum role and an optional expiry. The token value is shown once. Use it as
`Authorization: Bearer <token>`. See the [API reference](/pulsix/reference/api/).

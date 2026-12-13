---
title: First setup
description: The setup wizard that runs once on a fresh installation.
sidebar:
  order: 3
---

On the first visit to a fresh installation Pulsix shows a setup wizard. It runs only
while no user exists; afterwards the page returns "already completed".

## The setup token

Until the first administrator exists, anyone who can reach the installation could
open the wizard. To make sure the person running it is the person who installed
Pulsix, the wizard asks for a **setup token**, a code of the form
`XXXX-XXXX-XXXX-XXXX` that only someone with access to the server can read.

- **From the log.** While setup is open, the manager writes the token, and a link
  that already contains it, to its log every time it starts:

  ```sh
  docker compose logs manager | grep -i "setup token"
  ```

- **On demand.** To show the token and the link again at any time, run:

  ```sh
  docker compose run --rm cli setup-token
  ```

  If setup is already completed, the command says so.

The token field in the wizard shows this command with a copy button. Open the logged
link and the token is filled in for you; otherwise paste it into the
first step of the wizard. Case, spaces and dashes do not matter. A wrong token is
refused and the wizard says so; copy it again from the log. After repeated
wrong tokens from one address, further attempts from it are refused for a while. The token is derived from your master key, so it
is the same on every manager and after every restart, and nothing about it is stored.

## Steps

The wizard is a split page: the list of steps stands on the left, and on a phone a
compact *Step n of 4* bar replaces it. Enter submits the current step, and light and
dark mode both work.

1. **Instance administrator.** The setup token, the language of the interface, e-mail address,
   display name and a password of at least 12 characters. This account manages the installation itself
   (organizations, instance settings) and is also the owner of the first
   organization. The language you pick (English or Deutsch) becomes the instance
   default, see [Interface language](/pulsix/admin/configuration/language/); the
   wizard switches to it as soon as you choose.
2. **First organization.** A name and a slug; the button beside the slug field derives it from the name. The slug is part of every URL
   (`/o/<slug>/…`) and cannot be changed later.
3. **Outgoing mail (optional).** SMTP host, port, credentials and sender address.
   Mail is needed for invitation e-mails, password reset links and alert e-mails. You
   can skip this step and configure it later under *Settings → Instance → Outgoing mail*.
4. **Second factor.** The wizard ends on the security page of the new account and
   asks you to enrol an authenticator app or a passkey. Every account must have a
   second factor before it can work inside an organization.

## After setup

- Invite colleagues from *Settings → Organization → Members*; see
  [Team and roles](/pulsix/user/team-and-roles/).
- Add the first host; see [Hosts](/pulsix/user/hosts/).
- Create additional organizations under *Settings → Instance → Organizations*, or
  with *New organization* at the end of the organization switcher. Both are shown
  to instance administrators only; see
  [Users and organizations](/pulsix/admin/users-and-organizations/).
- Set up [backups](/pulsix/admin/backups/) and store the master key somewhere safe.
  A backup cannot be restored without it.

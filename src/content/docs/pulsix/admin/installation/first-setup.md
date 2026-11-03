---
title: First setup
description: The setup wizard that runs once on a fresh installation.
sidebar:
  order: 3
---

On the first visit to a fresh installation Pulsix shows a setup wizard. It runs only
while no user exists; afterwards the page returns "already completed".

## Steps

1. **Instance administrator.** The language of the interface, e-mail address,
   display name and a password of at least 12 characters. This account manages the installation itself
   (organizations, instance settings) and is also the owner of the first
   organization. The language you pick (English or Deutsch) becomes the instance
   default, see [Interface language](/pulsix/admin/configuration/language/); the
   wizard switches to it as soon as you choose.
2. **First organization.** A name and a slug. The slug is part of every URL
   (`/o/<slug>/…`) and cannot be changed later.
3. **Outgoing mail (optional).** SMTP host, port, credentials and sender address.
   Mail is needed for invitations, alert e-mails and status-page subscriptions. You
   can skip this step and configure it later under *Instance settings*.
4. **Second factor.** The wizard ends on the security page of the new account and
   asks you to enrol an authenticator app or a passkey. Every account must have a
   second factor before it can work inside an organization.

## After setup

- Invite colleagues from *Members* inside the organization; see
  [Team and roles](/pulsix/user/team-and-roles/).
- Add the first host; see [Hosts](/pulsix/user/hosts/).
- Create additional organizations from the instance administration page.
- Set up [backups](/pulsix/admin/backups/) and store the master key somewhere safe.
  A backup cannot be restored without it.

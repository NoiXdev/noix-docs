---
title: Mail
description: Outgoing mail for invitations, alerts and status page subscriptions.
sidebar:
  order: 3
---

Pulsix sends mail for user invitations, alert notifications (e-mail channel),
status-page subscriptions and incident updates.

Configure SMTP during [first setup](/pulsix/admin/installation/first-setup/) or later
under *Instance settings → Mail*:

| Setting | Example |
|---|---|
| Host | `smtp.example.com` |
| Port | `587` |
| Encryption | STARTTLS (recommended) or implicit TLS on 465 |
| Username / password | credentials of a sending account |
| From address | `pulsix@example.com` |

Use *Send test mail* to verify the settings. The password is stored encrypted with
the master key.

If mail is not configured, invitations show the invitation link on screen so you can
pass it on manually, and e-mail channels are disabled in alert routing.

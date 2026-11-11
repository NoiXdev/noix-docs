---
title: Mail
description: Outgoing mail for invitations, alerts and status page subscriptions.
sidebar:
  order: 3
---

Pulsix sends mail for user invitations, alert notifications (e-mail channel),
status-page subscriptions and incident updates. It also sends the e-mails about an
account: a link to choose a new password (from *Forgot password?* on the sign-in page,
or sent by an instance administrator), and a short notice when an instance
administrator set a temporary password, reset the second factor or deactivated the
account. See [Users and organizations](/pulsix/admin/users-and-organizations/).

Configure SMTP during [first setup](/pulsix/admin/installation/first-setup/) or later
under *Settings → Instance → Outgoing mail*:

| Setting | Example |
|---|---|
| Host | `smtp.example.com` |
| Port | `587` |
| Encryption | STARTTLS (recommended) or implicit TLS on 465 |
| Username / password | credentials of a sending account |
| From address | `pulsix@example.com` |

Use *Send test e-mail* to verify the settings. The password is stored encrypted with
the master key.

If mail is not configured, invitations show the invitation link on screen so you can
pass it on manually, and e-mail channels are disabled in alert routing. *Forgot
password?* then tells people to ask an instance administrator, who can set a temporary
password for them; sending a reset link is not available, and no account notices are
sent.

---
title: Mail
description: Outgoing mail for invitations, alerts and account e-mails.
sidebar:
  order: 3
---

Pulsix sends mail for user invitations, alert notifications (e-mail channels) and
failed or interrupted scheduled backups. It also sends the e-mails about an
account: a link to choose a new password (from *Forgot password?* on the sign-in page,
or sent by an instance administrator), and a short notice when an instance
administrator set a temporary password, reset the second factor or deactivated the
account. See [Users and organizations](/pulsix/admin/users-and-organizations/). The
same settings carry the personal notification e-mails people turn on for themselves
(see [Notifications](/pulsix/user/account-and-security/#notifications)).

[Status pages](/pulsix/user/status-pages/#e-mail-subscriptions) also use this mail setup
for their visitors' e-mail subscriptions: confirmation links and updates go out from the
same From address. Visitors' e-mail addresses are personal data and are included in
backups. Mail programs show a one-click unsubscribe for these e-mails only when your mail
server signs outgoing mail with DKIM; without it, the unsubscribe link in the message
still works.

Instance administrators set the installation's notification defaults under *Settings →
Instance → Notification defaults*: each event on or off, in the app and by e-mail, as
the base that organizations and people can override. Out of the box, in-app
notifications are on for run requests and devices waiting for approval and for critical
alerts; everything else is off, and e-mail is off. Turning e-mail on there sends mail to
every person who has not chosen otherwise.

Configure SMTP during [first setup](/pulsix/admin/installation/first-setup/) or later
under *Settings → Instance → Outgoing mail*:

| Setting | Example |
|---|---|
| Host | `smtp.example.com` |
| Port | `587` |
| Use STARTTLS | On (recommended): the connection is upgraded with STARTTLS, and sending fails if the server does not offer it. Off: no encryption at all |
| Username / password | credentials of a sending account |
| From address | `pulsix@example.com` |

Use *Send test e-mail* to verify the settings. The password is stored encrypted with
the master key.

If the master key changed after the password was saved (for example, `.env` was
replaced with one that holds another `PULSIX_MASTER_KEY`), the stored password can no
longer be read. *Outgoing mail* then still shows the host, port, username, From address
and STARTTLS, with a notice above them that asks you to enter the password again. Until
you do, mail is not sent, *Send test e-mail* says the stored password cannot be read,
and saving the page with the password field left empty is refused. Type the password
into the password field and save; the notice disappears. For a server that needs no
password, turn on *Remove the stored password* and save instead.

Implicit TLS (SMTPS, usually port 465) is not supported; use a port that offers
STARTTLS, usually 587.

If mail is not configured, invitations show the invitation link on screen so you can
pass it on manually. A new notification channel cannot be of kind *E-mail*, and
existing e-mail channels cannot deliver. *Forgot
password?* then tells people to ask an instance administrator, who can set a temporary
password for them; sending a reset link is not available, and no account notices are
sent.

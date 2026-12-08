---
title: Troubleshooting
description: Common problems and where to look.
sidebar:
  order: 5
---

## The setup wizard does not appear

The wizard runs only while no user exists. If a user was created and you lost access,
use the recovery codes, or ask another owner to invite you again.

## A host's rules and alerts are not evaluated

Pulsix gives the evaluation of one host 30 seconds. A host that needs longer — a very
large one, with many checks and rules — is skipped, put back for 60 seconds, and the
manager logs an error naming it; it then fails again each time, so its alerts are not
evaluated and its states do not change. Other hosts are not held up by it. Reduce what
the host evaluates: fewer checks or items on it, or fewer rules on its checks.

## Agent shows "last seen … ago"

1. Check the service on the host: `systemctl status pulsix-agent` and its log
   (`journalctl -u pulsix-agent`).
2. The host must reach the manager's agent port outbound. Agents connect to the
   manager directly (8444 by default, the port set with `PULSIX_GRPC_LISTEN`).
3. A revoked or expired certificate is logged as such. For an expired one, re-run the
   install command with a fresh token. A revoked agent does not use a token while its
   certificate is still valid: remove it without `--keep-data`, then install it with a
   fresh token (see [Removing the agent from a
   host](/pulsix/user/agents/#removing-the-agent-from-a-host)).

## Playbook fails to connect

Check the SSH user, credential and jump host on the host page; *Test connection*
tries an SSH login from the zone's worker and shows the exact error.

## Mails are not delivered

*Settings → Instance → Outgoing mail → Send test e-mail* shows the SMTP server's response.
If the page shows a notice that the stored password can no longer be read, the master
key has changed since the password was saved: enter the password again and save (see
[Mail](/pulsix/admin/configuration/mail/)).

## A worker's certificate is about to expire

Worker certificates renew themselves automatically, so this is normally nothing to
act on. If the Workers page keeps showing the amber expiry warning while the worker
stays online, its identity directory is most likely not writable by the worker's
user (uid 65532) — check the worker's log for a renewal error and see
[Certificates renew themselves](/pulsix/admin/configuration/workers-and-zones/#certificates-renew-themselves)
for the fix.

If the certificate has already expired, the worker cannot renew any more and drops
offline. Recovering it needs a fresh enrollment: revoke and delete the worker on the
Workers page first (its name is otherwise still taken), then enroll it again — with
a new token or certificate bundle — or give the replacement a different name.

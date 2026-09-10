---
title: Troubleshooting
description: Common problems and where to look.
sidebar:
  order: 5
---

## The setup wizard does not appear

The wizard runs only while no user exists. If a user was created and you lost access,
use the recovery codes, or ask another owner to invite you again.

## Agent shows "last seen … ago"

1. Check the service on the host: `systemctl status pulsix-agent` (or the Windows /
   macOS equivalent) and its log.
2. The host must reach the zone worker on port 8443 outbound.
3. A revoked or expired certificate is logged as such; re-run the install command
   with a fresh token.

## Check reports "secret not found"

The check references a name that is missing from the host's `agent.yaml`. Add it
under `secrets:` and restart the agent; the host page lists the names the agent
currently reports.

## Playbook fails to connect

Check the SSH user, credential and jump host on the host page; *Test connection*
tries an SSH login from the zone's worker and shows the exact error.

## Mails are not delivered

*Instance settings → Mail → Send test mail* shows the SMTP server's response.

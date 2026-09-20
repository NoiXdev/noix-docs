---
title: Alerting
description: Alerts, notification routing, escalation, acknowledgement and maintenance windows.
sidebar:
  order: 6
---

## Alerts

An alert opens when an item stays in *warning* or *critical* for the duration its
rule defines, records every state change, and closes when the item returns to *ok*.
Open alerts appear on the dashboard and under *Alerts*, sorted by severity.

Actions on an alert:

- **Acknowledge** with a note: notifications stop, the alert stays open.
- **Snooze** until a time or until the state changes.
- **Silence** a host, group or item for a duration.
- **Create incident** publishes it to a status page with the affected components
  pre-filled.

## Notification routing

Routes live on monitoring groups (or as the organization default) and answer "who is
told, when, through what":

| Part | Example |
|---|---|
| Schedule | Business hours, Mon–Fri 08:00–18:00, Europe/Berlin |
| Minimum severity | warning and above |
| Channels | Slack `#ops-db`, e-mail `ops@example.com` |

Several routes per group cover nights and weekends differently from office hours. A
route can collect warnings into a **digest** sent at a fixed time.

**Escalation**: if a critical alert stays unacknowledged for N minutes, further
channels are notified and reminded every M minutes until someone acknowledges or the
alert resolves.

## Channels

E-mail, generic webhook (any HTTP endpoint with a body template), Telegram, Slack,
Mattermost, ntfy, Pushover, SMS via Twilio and PagerDuty. E-mail and webhook channels
exist today under *Settings → Notifications*, with a *Send test* button, and already
carry schedule notifications and the weekly digest (see
[Notifications](/pulsix/user/notifications/)); the other kinds and alert routing
arrive with alerting.

## Maintenance windows

Create a maintenance window on a host, a monitoring group or the organization, or
from the central list under *Monitoring → Maintenance*. During the window alerts on
the target are silenced and shown as *in maintenance*. A window is either
*internal* or *public*; public windows carry a title and text and are announced on
the status pages you select.

:::note[Availability]
Alerting ships with v0.4.
:::

Maintenance windows on a host, an inventory group or the organization exist today
(see [Maintenance windows](/pulsix/user/maintenance-windows/)) and already steer
schedules; monitoring-group windows, alert silencing and public windows arrive with
alerting and status pages.

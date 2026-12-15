---
title: Notifications
description: Send notifications through e-mail and webhook channels, with the seven events, how they reach a channel, how retries work, and what the webhook payload and signature look like.
sidebar:
  order: 8
---

Hortix tells you when a backup fails, when one does not run at all, when it works again, when a host goes offline and when a restore ends. It does that through **notification channels**: e-mail and webhook. Create them on the **Notifications** page or in the [config file](/hortix/guide/config-as-code/).

## Events

| Event | When |
|---|---|
| `run_failed` | A run of a job failed or was partial, for a job that was not failing before, and as a reminder about once a day while it keeps failing. |
| `run_missed` | A scheduled run did not arrive within the grace period (see [missed runs](/hortix/guide/policies-and-retention/#missed-runs)). |
| `run_recovered` | A job that was failing had a successful run. |
| `agent_offline` | A host has had no connection to the hub for five minutes. |
| `agent_online` | An offline host is connected again. |
| `restore_finished` | A restore finished. |
| `restore_failed` | A restore failed. |

A job that keeps failing does not send a message after every run. You get one when it starts failing, a reminder at most once in about 24 hours and one when it recovers.

## How an event finds its channels

- **Job events** (`run_*`, `restore_*`) go to the channels of the job's [policy](/hortix/guide/policies-and-retention/). In a policy, under **Notifications**, tick the channels. A job without a policy, or whose policy has no channels, notifies nobody.
- **Host events** (`agent_offline`, `agent_online`) go to **every** channel.
- A channel can limit itself to some events. With every event ticked, it gets all of them, including kinds added later.

Only jobs that are present on an active host alert. A revoked host sends nothing.

## E-mail

| Field | Meaning |
|---|---|
| **Host**, **Port** | The SMTP server. An empty port uses the default of the security: 587 for STARTTLS, 465 for TLS, 25 for none. |
| **Security** | `STARTTLS` (the default), `TLS` (implicit) or `None`. With `None`, mail and login go in clear text, and a login is refused except on a loopback address. |
| **Username**, **Password** | Optional login. A password needs a username. |
| **From**, **Recipients** | The sender and one address per recipient. |

## Webhook

Hortix sends an HTTP `POST` with a JSON body to the URL. Any `2xx` answer counts as delivered. A redirect is not followed and counts as a failure. The URL often carries a token, so it is shown in full to admins only. Viewers see just `scheme://host/…`, and errors name only the scheme and host.

A body looks like this:

```json
{
  "event": "run_failed",
  "at": "2026-12-15T03:00:41Z",
  "agent": { "id": "346d7f09-78c2-4cbb-a8df-1b92bfa2ea19", "name": "web-1" },
  "job": "shop",
  "run": { "id": "…", "status": "failed", "error": "…" },
  "expected_at": null,
  "since": null,
  "message": "The backup of web-1/shop failed.",
  "url": "https://hortix.example.com/jobs/346d7f09-78c2-4cbb-a8df-1b92bfa2ea19/shop"
}
```

- `run` is `null` for events without a run. `job` is empty for host events.
- `expected_at` is set for `run_missed`. `since` is set on reminders and recoveries (when the job started failing) and on `agent_online` (when the outage began).
- `url` is a link into the web interface, and `null` unless the hub knows its public address (`hub.public_url`).
- All times are UTC in RFC 3339.

Requests carry these headers:

| Header | Value |
|---|---|
| `X-Hortix-Event` | The event name. |
| `X-Hortix-Delivery` | A delivery id, identical on every retry. Use it to drop a repeat. |
| `X-Hortix-Signature` | `sha256=<hex>`, the HMAC-SHA256 of the raw body with your **signing secret**. Only when a signing secret is set. |
| `User-Agent` | `hortix/<version>` |

Check the signature on the raw bytes before you parse the body:

```sh
printf '%s' "$BODY" | openssl dgst -sha256 -hmac "$SIGNING_SECRET"
```

## Delivery and retries

Events are written to a queue and sent by the hub, so a slow mail server never holds up a backup. A failed send is retried after 1 minute, 5 minutes, 15 minutes, 1 hour and 6 hours. After the sixth attempt the delivery is marked failed. The **Last delivery** column of the channel shows *Sent*, *Retrying* or *Failed* with the last error. The [metrics](/hortix/guide/monitoring/) count pending and failed deliveries, and the health endpoint turns unhealthy when one failed for good in the last 24 hours.

Choose **Send test** on a channel to check it. The test always reaches that channel, whatever its events are.

## Language

Each channel has a language, English or German, for the subject and text of its messages. The webhook field `message` follows it. The JSON field names do not change.

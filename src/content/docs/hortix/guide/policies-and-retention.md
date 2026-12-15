---
title: Policies and retention
description: Schedules, the default policy and per-job assignment, time zones, missed runs, and how keep-last, daily, weekly and monthly retention choose what to delete.
sidebar:
  order: 3
---

A **policy** answers three questions for a job: when does it run, where do the archives go, and how many does Hortix keep. A policy has:

- a **schedule**, a cron expression;
- one or more **targets**, uploaded in the order you select them;
- a **retention**;
- optionally some [notification channels](/hortix/guide/notifications/) for the events of its jobs.

Create policies on the **Policies** page or in the [config file](/hortix/guide/config-as-code/).

## Which policy a job uses

A job uses the **default policy** unless you assign another one. The first policy you create becomes the default, and you can move the default with **Set as default**. To give one job its own policy, open the job and choose a policy under **Policy**. **Default policy** puts it back.

A job with no applicable policy is neither scheduled nor can it be run by hand. **Run now** answers "No policy applies to this job". This is the case until you create a policy.

You cannot delete a policy while it is the default or while jobs are assigned to it. If the config file declares a policy as the default, the web interface cannot change the default until you remove that claim from the file.

## Schedules

The schedule is a standard cron expression with five fields: minute, hour, day of month, month, day of week. `0 3 * * *` is every day at 03:00. Descriptors such as `@daily` also work. A time zone prefix (`CRON_TZ=`, `TZ=`) is refused.

Schedules run in the **agent's time zone**, which is UTC unless you set one. Set it with `HORTIX_AGENT_TIMEZONE` (or `agent.timezone` in the config file) on every agent, for example `Europe/Berlin`. Different hosts can use different zones.

The agent evaluates the schedule itself. It never waits for the hub, and it never catches up: if the host was off at 03:00, the job does not run twice at 08:00 to make up for it. A late firing runs once, and the next one is computed from the current time.

Only one run of a job can be active on a host. A firing that finds the previous run still going is recorded as `Skipped (busy)`, and the job's health shows a warning until the next successful run.

## Missed runs

The hub also watches the schedule. If a slot passes and no run for it arrives within the grace period, the hub records the run as `Missed`, and the job counts as failed. The grace period is 30 minutes. Change it with `hub.missed_grace` in the config file, at least 5 minutes. A run may also start up to 5 minutes before its slot and still count for it.

The hub judges slots only for hosts that have been connected for a couple of minutes, so a hub restart or a reconnect does not cause false alarms. After a longer gap it judges the newest overdue slot only.

## Retention

Retention decides which archives of a job stay on a target after an upload. It runs on every target right after an upload succeeded. It is made of four rules, and a rule set to 0 is off:

| Rule | Keeps |
|---|---|
| **Keep last** *n* | The *n* newest archives. |
| **Keep daily** *n* | The newest archive of each of the last *n* days that have archives. |
| **Keep weekly** *n* | The newest archive of each of the last *n* weeks that have archives. |
| **Keep monthly** *n* | The newest archive of each of the last *n* months that have archives. |

An archive is kept if **any** rule keeps it. Hortix deletes the rest. The newest archive is always kept, even if every rule is off. With all four rules at 0 nothing is deleted, and the archives pile up.

For example, with last 3, daily 7, weekly 4 and monthly 6, a job that runs every night keeps the last three runs, one per day for a week, one per week for a month and one per month for half a year.

Details:

- Days, ISO weeks and months are counted in **UTC**, from the time in the archive's name.
- "Last *n* days **that have archives**" counts days with an archive. A gap of a week does not push older archives out of the daily rule.
- Retention looks only at archives of the job below the host's own folder whose names Hortix wrote. Anything else you put there is left alone.
- A job with [label problems](/hortix/guide/labels/#when-a-label-is-wrong) is backed up without retention.
- A retention error on one target (for example a failed delete) is a warning on the run. The upload still counts.

### Safety backups

The [safety backup](/hortix/guide/restore/#the-safety-backup) of a restore goes to a `pre-restore/` folder of the job and is not part of these rules. It is removed by retention once it is older than 7 days.

## Retention is the only thing that deletes

Hortix deletes archives in exactly two cases: retention, and the 7-day rule for safety backups. Deleting a policy, a target, a job or a host does not delete archives.

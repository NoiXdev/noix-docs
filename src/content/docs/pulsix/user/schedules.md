---
title: Schedules
description: Run job templates on a timetable
sidebar:
  order: 4.5
---

*Schedules* runs a job template automatically, on a timetable you define once. Each
schedule belongs to one job template and appears both on the *Schedules* page and,
filtered to just that template, from the template's own *Schedules* action.

## Simple and cron mode

A schedule fires either on a **simple** timetable or on a **cron expression**.

Simple mode covers the timetables most schedules need, without learning cron syntax:

- **Every N minutes** — every 1, 2, 3, 4, 5, 6, 10, 12, 15, 20 or 30 minutes (the
  values that divide an hour evenly).
- **Every N hours** — every 1, 2, 3, 4, 6, 8 or 12 hours.
- **Daily** at a time of day.
- **Weekly** on one or more weekdays, at a time of day.
- **Monthly** on a day of the month (1–31), at a time of day. A month without that
  day — day 31 in a 30-day month — simply skips it.

Cron mode accepts a standard five-field expression (minute, hour, day of month,
month, day of week) plus the shorthands `@hourly`, `@daily`, `@weekly` and
`@monthly`. When both a day of month and a day of week are restricted, either one
matching is enough to fire — the usual crontab meaning. Whichever mode you choose,
the editor shows the next five times the schedule will run before you save, so you
can check it does what you expect.

## Time zones and daylight saving

Every schedule has its own time zone, independent of your own or the server's. A
time that falls in the spring-forward gap runs at the first valid minute after the
gap; a time that occurs twice during the autumn fall-back runs once, at its first
occurrence.

## Guards

- **Overlap**: by default, a schedule **skips** a run that is due while an earlier
  run of the same template is still active, and records why. Switch this to
  **queue** to let runs of the same template stack up instead. The guard is there
  to stop runs piling up, and it does; it is not an exclusive lock, so two starts
  landing in the very same instant — a scheduled one and a webhook for the same
  template, say — can both find nothing running and both go ahead. A playbook that
  must never run twice at once should say so itself.
- **Catch-up**: if Pulsix was unable to fire a schedule on time — during an
  upgrade or an outage — enabling catch-up runs the most recent missed occurrence
  once things are back, as long as it is within a configurable window (1 minute to
  24 hours). Beyond that window, or with catch-up off, the missed occurrence is
  simply recorded as missed and the schedule resumes at its next regular time.

## Maintenance windows

A schedule decides what happens when a host it would run on is in a
[maintenance window](/pulsix/user/maintenance-windows/) at the time the run is due:

- **Run anyway** (the default): patch runs often belong inside a window.
- **Skip the run**: when any targeted host is in a window, the run does not start and
  is recorded as *skipped (maintenance)*.
- **Leave those hosts out**: the run starts on the other hosts only, and the history
  says how many were left out. When every targeted host is in a window, the run is
  skipped.

If Pulsix cannot check the windows at that moment, the run does not start and is
recorded as failed — a guard that cannot be evaluated never lets a run through.

## Follow-ups

When a scheduled run has [follow-up runs](/pulsix/user/playbooks-and-jobs/#follow-up-runs),
they follow the schedule: its maintenance guard applies to the hosts of each follow-up
(*skip* skips the follow-up if any of them is in a window, *leave those hosts out*
drops them, *run anyway* changes nothing), and its notifications cover them, with a
line naming the run they followed. The overlap guard applies to the scheduled run
only: a follow-up whose template is still running waits instead. *Run now* starts its
own run regardless of maintenance windows, but that run's follow-ups still follow the
schedule's maintenance setting, because the chain started from the schedule.

## Overrides

A schedule can override the template's `limit` pattern and extra variables for its
own runs, without changing the template itself. The extra variables are edited as JSON
in a code editor. A *secret*-typed extra variable is
stored encrypted, exactly like on the template, and is shown only as *set* — leaving
it unchanged when you edit the schedule keeps the stored value. Running a schedule
manually with *Run now* applies the schedule's own overrides to that run. *Retry
failed* on a scheduled run repeats that run's overrides on the hosts that failed, for
**seven days** after it failed (a retry of a retry does not extend that week); the run
view says until when. After that, once the schedule is deleted, or when the run set a
*secret*-typed extra variable — secrets are never kept past their run — the retry uses
the template's own `limit` and extra variables. Anyone who may start runs can retry,
so a retry may repeat a schedule's non-secret overrides on the failed hosts.

## Pause, pause all, run now

- **Pause** stops one schedule from firing without deleting it; **Resume** picks it
  back up at its next regular time.
- **Pause all** stops every schedule in the organization at once — useful right
  before planned maintenance.
- **Run now** fires a schedule immediately, outside its timetable, with the
  schedule's overrides, and takes you straight to the run. Guards — overlap and
  maintenance windows — do not apply to a run you start yourself.

Each schedule keeps a history of its most recent decisions — fired, skipped (overlap
or maintenance), missed or failed, and why — up to the newest 500 entries.

A schedule can also tell people about its runs — see [Notifications](/pulsix/user/notifications/#schedule-notifications). The template's *All runs* rules and the organization's run rules
apply to scheduled runs on top.
The schedules list itself has a **Notify** column showing which categories
(failure, change, success, skipped) each schedule is configured to report on, so
you can spot one with no notifications set up without opening it.

## Paused for review after an assistant's change

When an assistant changes something that decides what a schedule runs — the job
template's playbook, hosts, limit, variables or their schema, credentials, vault
identities, follow-ups, agent enrolment or variables mode, the text of an editor
playbook it uses, or its repository's address, branch, subpath or credentials, also
for a template the schedule's template starts as a follow-up, an inventory value
(group value, host value or field default) its run would receive, or which hosts the
run reaches and how (group membership, a group's position or name, a host's jump host,
SSH settings or zone) — the
schedule is paused in the same moment and shows *Paused: changed by an assistant, needs
review* with a link to a review request. The review shows what changed, old next to
new. **Approve** resumes the schedule; **Reject** leaves it paused. Resuming it
yourself also closes the review. A schedule that was already paused stays paused after
the review: the review only clears the notice, and resuming stays your decision. Runs
already waiting to start when the change happened still run once. A schedule or trigger
request whose template has such unreviewed changes says so on its approval page. A change made by a
person pauses nothing.

## Calendar

Below the list of schedules, the calendar shows what ran and what will run:

- **Week** — seven days in three-hour rows, the way a wall planner shows them. A
  schedule that fires several times in one block appears once with a count.
- **Month** — six weeks at a glance, up to three schedules per day.
- **List** — every occurrence and maintenance window in order.

Upcoming runs are grey. Past runs are coloured by their result: green for succeeded,
red for failed or not started, yellow for skipped, missed or cancelled, cyan while
still running. Maintenance windows are violet bars. Click a past run to open it, or
an upcoming one to open its schedule. A schedule that fires very often (every
minute, say) is shown only in part, and the calendar says so. Times are shown in
your browser's time zone.

## Terraform workspaces

A schedule or webhook can target a Terraform workspace instead of a job template: the schedule "Plans workspace …", and a call to the webhook plans the workspace. They are listed on the workspace's Automation card. The Notifications section of a workspace schedule offers "on failure" (a plan it could not start, or a plan it started that failed) and "skipped / missed". A workspace schedule's "Run now" starts a plan and has no dry run. A webhook of a workspace skips pushes to other branches (`skipped_branch`); see [Automation](/pulsix/user/terraform/automation/).

A schedule of a job template that takes its hosts from a Terraform workspace:

- "This template takes its hosts from a Terraform workspace; maintenance windows do not apply to them." The maintenance setting has no effect: "Skip the run" never skips and "Leave those hosts out" leaves none out.
- A run that waits for the workspace's apply counts as active. With "Skip when a run of this template is still active" every occurrence is skipped while a run waits; leave it unticked so that each occurrence replaces the waiting run under "Only the newest run waits".
- An occurrence skipped because the template skips runs while the workspace has unapplied changes is recorded as `skipped_not_in_sync` and reaches the "skipped / missed" rules.

## Who may do what

Anyone who can see the organization's job templates can also see its schedules. An
**operator** (or higher) can create, edit, pause, resume, delete and run schedules; a
**viewer** can only read them.

## Deleting a job template

Deleting a job template also deletes every schedule and incoming-webhook trigger
built on it, along with their run history. Check a template's *Schedules* list
before deleting it if it has automation attached.

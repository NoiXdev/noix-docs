---
title: Playbooks and jobs
description: Connect repositories, define job templates and follow runs live.
sidebar:
  order: 4
---

## Sources

- **Repositories**: connect a Git repository under *Playbooks → Repositories* with an
  SSH key or access token. Pulsix lists its playbooks and installs the collections
  and roles from `requirements.yml` before each run — the sync job fetches the
  repository (clone, or update an existing checkout) into the worker's cache and
  runs the requirements install; a repository's own page shows when it last synced
  and why it failed, if it did. The requirements install also lands in the repo's
  own cache path, so a re-sync finds the already-installed roles. Besides the manual
  *Sync* button, a repository's *Triggers* action sets up a webhook that syncs it on
  every push from your Git host — see [Webhook triggers](/pulsix/user/webhook-triggers/).

### Git server key pins

A repository's Git server is pinned automatically: the first successful sync records
the key the server presented, and from then on every fetch demands exactly that key.
A server whose key **changes** refuses every fetch before anything is transferred —
the sync fails with an error naming the repository and the fingerprint the server now
presents. The repository read then shows *pin state: full* with the fingerprint, and
**Unpin key** on the repository dialog clears the pin; the next successful sync pins
whatever the server then presents (trust on first use). Changing a repository's URL
clears the pin too — the pin belongs to the server the URL names. Repositories pulled
over HTTPS have no server key to pin.

- **Editor**: small ad-hoc playbooks can be written directly in the browser. They are
  versioned inside Pulsix and suit one-off tasks; anything substantial belongs in a
  repository.

### Shared with you by the installation

If your installation is run by a service provider, a repository can also be one
they maintain centrally for every customer — marked in the list and on its own
page so you always know which is which. Its name, URL, branch and subfolder are
managed by the installation and shown disabled: they still describe the
repository, this is just not the place to change them. What is yours is the
credential: add your own under **Credential** the same way you would for a
repository you created yourself, and *Sync*, runs and everything else work
exactly as they do for a repository you own outright.

A shared repository never comes with a credential already attached — not even
one the installation controls. Nobody can clone from it on your behalf until
you supply your own, and nothing about the credential you add is ever visible
from any other organization on the installation, or to the installation's own
administrators. If the repository's branch or path changes, you see the
update immediately; your own credential is never touched by it.

## Job templates

A job template combines a playbook with everything a run needs: the inventory scope
(whole organization, a group, a host list), an optional `limit`, extra variables
(with their own schema, so they are entered in a form) and a default SSH credential
for hosts that do not carry their own. Templates appear as *Run* buttons on
dashboard, host and group pages.

If the playbook's repository has [vault identities](/pulsix/user/credentials-and-jump-hosts/#encrypted-files-in-a-repository),
a template gets that whole set automatically. Under **Vault identities** on the
template itself you can add more, labelled passwords this template needs on top —
useful when one template's extra variables pull in files the repository's own set
does not cover. A label the template adds that matches one of the repository's own
resolves to the template's password, not the repository's; give a template's own
vault identity a label no other repository or template is using unless you mean to
override it this way.

A job template can be shared by the installation too, the same way a
repository can be: the playbook, its path, the default limit and the extra
variables are managed centrally and shown disabled, while the **scope** and
the **SSH credential** are yours to set — a template does nothing without
them, so they stay yours to fill in and change at any time.

**Delete**, on the template's own dialog, removes it along with every schedule
and incoming-webhook trigger built on it — see
[Deleting a job template](/pulsix/user/schedules/#deleting-a-job-template). A
template shared by the installation cannot be deleted from inside an
organization; only the **scope** and **SSH credential** you added are yours to
remove.

## Running and following a job

*Run* shows a confirmation with the resolved host list, then the run page. Its
sidebar shows the run's status, the actions, and the facts: zone, worker, what
triggered it (a schedule links to it), and when it started and finished. The actions are
*Cancel run* while the run is live and *Retry failed* once it has ended; the page
is split into sections:

- **Result**: progress by play and task, the state of each host, and a card for every
  failed task with the error and, where Pulsix can tell, a hint such as a missing
  host variable,
- **Run group**, when the run has siblings started by the same trigger, with a link to
  each,
- **Event log**: the live log, colour-coded for ok, changed, failed and skipped, with
  every secret the run used replaced by `[redacted]`
  ([details](/pulsix/admin/security/#run-logs)); it comes last because it grows,
- when the playbook's repository or template carries any, a **Vault identities**
  section listing every label the run received and whether it came from the
  repository or the template — the place to check first when a run fails to
  decrypt a file, since Ansible's own error never says which label it was
  missing. The section also says *recorded at claim time* once the run has
  started: that is exactly what the run was given, unaffected by any later
  edit to the repository or template. A run that has not started yet shows
  *computed from current configuration* instead, since there is nothing to
  record until it does.

If the worker running a job disappears, Pulsix hands the job to a worker again; the
log shows each attempt separately. After the configured number of attempts the job
fails with an explanation instead of being retried forever.

Template variables of type *secret* are stored encrypted and shown only as *set*;
leaving such a field unchanged when you edit the template keeps the stored value.

Runs are kept for the configured [retention](/pulsix/admin/configuration/retention/)
period and listed under *Runs*. A whole row opens the run, and its **⋯** menu has
*Open* and, for a run that is queued or still running, *Cancel run*. Filter the list
by status, kind and what started a run — by hand, a schedule (and which one), a
webhook or Pulsix itself. You can also filter by host: the *Runs* section of a [host's page](/pulsix/user/hosts/#runs-for-a-host)
links to the runs that targeted that host, shown as a removable *Host: name* chip that
works together with the other filters.

### Cancelling a run

*Cancel run* stops the run on the worker. The playbook is asked to stop and given a few
seconds to finish what it is doing; whatever it has not ended by then is ended along
with everything else the run started on the worker. The job becomes **cancelled**,
the live log stops, and Pulsix starts nothing new on any host.

This needs a worker of this release or newer (see the
[changelog](/pulsix/reference/changelog/)). A worker you added from the Workers page
keeps the image version it was started with when you upgrade Pulsix, and on an older
worker *Cancel run* marks the run cancelled while the playbook keeps running there, so
update those workers' images after every upgrade. The run page tells the two apart:
on a run cancelled on such a worker it warns that the playbook may still be running
against every host.

What it cannot take back is a command that was already running on a host. Dropping
the connection does not interrupt work that is under way on the other end, so such a
command may continue there until it finishes on its own.

The run page marks those hosts. A cancelled run shows, per host, what Pulsix saw up
to the moment of the cancel: *interrupted* together with the name of the task that
was running, *no task in flight* (the host was between tasks at that moment, which
is not the same as having completed the playbook) or *never started*. When at least
one host is *interrupted*, the page carries a warning saying that the command may
still be running on that host. When Pulsix cannot confirm that the worker stopped
the playbook (an older worker, or a run that was handed to another worker after its
first one went away), the warning covers every host instead, whatever each was doing.

Check the interrupted hosts before you re-run, and keep in mind that a host with no
task in flight can still have been only partly changed. Starting the playbook again
while a command from the first run is still finishing means two runs changing the
same host at the same time, which is usually worse than the situation you cancelled.

## Ad-hoc commands

*Hosts → select hosts → Run command* runs a single shell command against the
selected hosts without a playbook or a template — useful for a one-off check or
fix. It streams to the same run page as a template run, with the same per-host
results.

## Where a job runs

A job runs on a worker of the zone the target hosts belong to. A template that spans
zones is split into one job per zone automatically.

## Automating a run

Besides starting a run by hand, a job template can run on its own timetable — see
[Schedules](/pulsix/user/schedules/) — or on an incoming webhook from your Git host
or another tool — see [Webhook triggers](/pulsix/user/webhook-triggers/). The run
page names what started a run (*Manual*, *Schedule* or *Webhook*), and a scheduled
or webhook-triggered run links back to what fired it.

:::note[Availability]
Repositories, templates, live runs, ad-hoc commands, schedules and webhook triggers
ship with v0.2.
:::

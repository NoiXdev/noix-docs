---
title: Assistant access
description: Let an AI assistant set up inventory, repositories and job templates and read job logs, while every run waits for your approval.
sidebar:
  order: 8.5
---

Assistant access lets an AI assistant such as Claude work in one organization through
the Model Context Protocol (MCP): it can set up the inventory, repositories, playbooks
and job templates, and read jobs and their logs. It can never start a run on its own:
it asks, and a person approves each run in Pulsix.

Pulsix enforces every limit itself. Whatever client uses an assistant token, it gets
the same limits:

- An assistant token works only at the assistant endpoint. The REST API refuses it.
- It reaches only the **areas** you chose when you created it, and never more than its
  role allows.
- It never sees or sets a secret: credentials appear by name only, and secret variables
  read as *set*. It may mark a new variable secret only while that variable holds no
  value. A person sets secrets in Pulsix.
- It cannot delete anything except a host's membership in a group, and it cannot touch
  hosts directly (no ad hoc commands, no bootstrap, no connection test).
- Every change it makes appears in the activity feed with the token's name.

## Turn it on

Assistant access is off for every organization until an owner or admin turns it on
under *Settings → Organization → General → Assistant access*. While it is off, every
assistant token of the organization is refused, including tokens created earlier and
connections that are already open.

## Create an assistant token

1. Open *Settings → Organization → API tokens* and choose **Create token**.
2. Choose the kind **Assistant token**, a name, a role and an expiry date.
3. Tick the areas the assistant may use:

   | Area | Lets the assistant |
   |---|---|
   | Inventory: read | see hosts, zones, groups with their variables and the rendered inventory |
   | Inventory: write | also create and change hosts, their SSH settings, groups, group schemas and variables, and memberships |
   | Repositories & playbooks: read | see repositories and playbooks |
   | Repositories & playbooks: write | also create and change repositories, sync them and register playbooks |
   | Job templates: read | see job templates |
   | Job templates: write | also create and change job templates |
   | Credentials: names only | see the names and kinds of credentials, so it can reference them |
   | Jobs: read | see jobs, their logs and run requests |
   | Jobs: request runs | also ask for runs and retries, and cancel the runs its own requests started |
   | Schedules & triggers: request | ask for schedules and webhook triggers to be created, changed, resumed or given a new secret (a person approves each), and pause or delete schedules and disable or delete triggers directly |
   | Monitoring groups: change hosts | also add a host to a monitoring group by hand, exclude it, or remove that entry so the group's rule alone decides again. Takes effect at once for the group's checks, alert rules, alert routes and maintenance windows; pauses nothing and notifies nobody |
   | Waiting devices: approve | list the devices waiting after a [rollout link](/pulsix/user/agents/#approving-devices) and approve or reject them in your name. **Personal assistant tokens only** (see below) |

   A write area includes its read area. Areas the chosen role does not cover cannot be
   ticked: the write areas, *Credentials: names only* and *Jobs: request runs* need the
   operator role.
4. Copy the token. It is shown once.

*Monitoring groups: change hosts* includes reading monitoring and needs the operator
role. *Waiting devices: approve* cannot be given to an organization token: create a
personal assistant token under *My account → API tokens* instead. It works only while you
hold the permission to approve devices in that organization (operator or above, or the
permission **Approve waiting devices**, personally or through an [access
group](/pulsix/user/access-groups/)) and the token's role there is your own. Approving
turns the device's monitoring on; rejecting removes the device and cannot be undone. The
activity feed names the token.

A personal assistant token can also hold *Jobs: request runs* below the operator role,
when you hold **Run templates** in that organization, personally or through an access
group, and the token's role there is your own (see [Access groups and
permissions](/pulsix/user/access-groups/#through-the-assistant)). The assistant then asks
for runs and retries of the templates your permission covers, and only those: a request
for another template is refused with *You may request runs of other templates, not …*.
It never runs anything itself, and an operator, admin or owner approves each request, as
for everyone else. An organization token never gets this.

Every tool an assistant can use, with the area that unlocks it and the role it needs, is
listed under **Developer → MCP** (see [Developer area](#developer-area)).

Give the assistant the narrowest set that does the job. To set up an inventory and job
templates and read the logs, *Inventory: write*, *Repositories & playbooks: write*,
*Job templates: write*, *Credentials: names only* and *Jobs: request runs* are enough.

## Approve a run

When the assistant asks for a run, it gives you a link. The request also appears on the
*Run requests* tab of the *Runs* page, whose tab shows how many are waiting, and the
navigation shows the same number. If you may approve
runs, the browser tab shows it too: its title starts with the number of waiting
requests, for example `(2) Pulsix`, and its icon gets a blue dot, both gone once nothing
waits. Only the organization open in that tab counts, and the number refreshes about
every 30 seconds. Some browsers show a different tab icon and then no dot; the number
in the title still appears.

To hear about waiting requests without the app open, have them announced on your
channels — see [Notifications → Run
requests](/pulsix/user/notifications/#run-requests).

The request page shows the reason the assistant gave and everything the run would use:
the template, the playbook with its repository, branch, subpath and the credential the
repository is read with, the limit, the hosts the run is given (the limit then decides
which of them it plays on) with how they are reached, the credentials and vault identities by name, and the extra variables with secrets masked.
It also names the token that asked and the person the token belongs to. If that token
can no longer ask for runs here (it was revoked, expired or deleted, or the
organization no longer allows it), the page says so; approving still starts the run.

**Approve** and **Reject** sit at the top of the page, in its header (right under the
title on a phone), with *Approving starts exactly what this page shows.* Every notice
about the request shows in the header too, above the picture: that it changed since you
opened it, the zones an earlier attempt already covers, a workspace that is not in sync,
a wait for the repository's sync or its failure, a token that can no longer ask, a
Terraform request's refusal (with *Reload* when its plan changed), and the open change
reviews of a schedule or trigger. A menu lists the picture's sections; in a window narrower than 1280 pixels the page is one
column with the menu above it, and a link ending in `#vars` opens the page at the extra
variables.

- **Approve** starts the run, with you as the one who started it.
- **Reject** refuses it. It asks first, naming the request's reason; the question stays
  open while the rejection is sent, and a refusal shows inside it.

Approving needs the operator role or higher and a signed-in browser session; no token
can approve. If anything the run would use changed after you opened the page, the
approval is refused and the page reloads, so you never approve something you did not
see. If the page notices a change while you have it open, it shows a notice and
**Approve** waits until you choose **Review the new version**. A change here means any
of it: another credential or jump host, even one with the same name, a different
credential for the repository, or a new value for any variable the run uses, secrets
included. The facts Pulsix gathers about a host are not part of it: refreshing them does
not stop an approved run. The run stays bound to what you approved until a worker starts it: if anything it
would use changes in between, the run fails with a note saying so instead of running
something you did not see, and the assistant has to ask again. An approved run also only
ever reaches the hosts you approved: if a host joins the template's hosts in the moment
between your approval and the run being queued, the run stops with "the run's hosts
changed after it was approved" — ask for the run again to see the new host list. A host
that left in the meantime is simply skipped. If starting an approved run fails partway,
the request waits again; approving it once more starts every host that did not run
exactly once, never the ones that did, even if a worker picked up part of the first
attempt in the meantime. Approving again is refused, and nothing starts, if it would add
a host to a zone where the first attempt's run is already queued or ran: the page names
the zones and the hosts that run does not cover. File a new request for those hosts, or
approve again once the earlier run in that zone has been withdrawn. A request that nobody approves expires after the
time the assistant asked for: one hour unless it says otherwise, at least 5 minutes and at
most 24 hours.

A request is checked when the assistant makes it: a host outside the template's limit,
or a template whose hosts match nothing, is refused right away rather than at approval.
One token can have at most 20 requests waiting; further requests are refused until some
of them are approved, rejected or expire.

### What a request can ask for

Besides a reason, the assistant can ask for:

- **A dry run.** The run checks what it would change without changing it, and shows
  the differences. The request page says *Dry run* at the top. A dry run needs your
  approval like any run (tasks that are written to run even in a dry run still do),
  and it starts no follow-ups.
- **Fewer hosts**: a list of hosts, or host names with `*` wildcards joined by `,` or
  `:` and `!` before a name to leave it out. This only narrows the template's own
  hosts; a host outside them is refused. The page lists exactly the hosts that will run.
- **Values for the template's extra variables**, shown by value on the page. This
  works only for templates that declare their extra variables, and only for variables
  that are not secret: a name that is a secret anywhere the run takes values from (the
  template, the inventory groups of its hosts, the repository) is refused, as are names
  Ansible or Pulsix use themselves (anything starting with `ansible_` or `pulsix_`, and
  Ansible's own reserved names). Names of vault-encrypted repository variables count as
  secrets too: workers report them (names only, never values) with each sync, and the
  repository's playbook list shows them. A repository last synced by an older worker
  does not have them yet — sync it again after updating the workers, and until then
  declare such names as secret in the template. The values are passed to the playbook as
  plain text: Ansible never evaluates them as templates or lookups. A retry of such a
  run uses the same values.

### The commit that runs

For a playbook from a repository, the request page shows the commit of the
repository's last successful sync, and **exactly that commit runs** — not whatever the
branch points to when a worker starts. While the request waits, a newer sync changes the
commit, and the page asks you to review again. Approving is not possible while a sync of
the repository is waiting or running, or when Pulsix does not know which commit the last
sync fetched (for example right after an update of Pulsix, or after the repository's
address, branch or subpath changed): sync the repository first. Follow-ups that use the
same repository run the same commit; the page says which follow-ups run their own
repository's current state instead. The run and the job page show the commit. A
pinned run needs an up-to-date worker; with only older workers in its zone it waits.

The assistant can also ask to **sync first**: the request then waits for a sync of the
repository (it starts one if none is waiting) and becomes ready for approval with the
fresh commit once the sync has finished, or fails with the sync's error. A request
waiting for a sync counts against the 20 and gives up after one hour.

### Schedules and webhook triggers

A schedule or a webhook trigger starts runs later without anyone approving each one, so
the assistant cannot set one up on its own. It asks instead, and the request appears
with the run requests under *Runs → Run requests*:

- **A schedule request** shows the schedule as it would be — template, name, timetable,
  time zone, overlap and catch-up rules, maintenance handling, limit and extra
  variables — and, for a change, the current values next to the new ones. Values the
  assistant set are marked, and they follow the same rules as in a run request: never
  evaluated by Ansible, no secrets, no reserved names.
- **A trigger request** shows the trigger as it would be: what it starts, the signature
  preset, the timestamp header, the allowed addresses, what happens when a run is
  already active, how the request body maps to variables and the rate limit. When you
  approve a new trigger or a new secret, **the secret is shown to you once**, in the
  approval dialog; copy it into the sending system then. The assistant never sees it: it
  gets the trigger's address and settings only.

Approving needs a signed-in browser session, the permission to change job templates
(or repositories, for a repository-sync trigger) and to run them. The assistant can
pause or delete a schedule and disable or delete a trigger without asking, because
that only stops runs. A change it asks for keeps a trigger you disabled disabled.

If an assistant changes a job template, an editor playbook or a repository that a
schedule or trigger uses, that schedule or trigger stops until a person reviews the
change; see [schedules](/pulsix/user/schedules/#paused-for-review-after-an-assistants-change).

### Follow-ups of an approved run

A template can name [follow-ups](/pulsix/user/playbooks-and-jobs/#follow-up-runs): other
templates that start when the run succeeds. An approved assistant run starts them only
when your organization allows it. The switch is *Approved runs start follow-ups* under
*Settings → Organization → General → Assistant access*; it is off by default. Only owners
and admins signed in to the web interface can change it, no token can, and it can be
changed whether assistant access is on or off.

- **Off.** The request page still lists the follow-ups, by name, with a note that
  approving starts none of them. The approved run is the only run that starts.
- **On.** The **Follow-ups** section of the request page shows each follow-up with its
  template revision, the hosts it can run on (its own targets among the hosts the run
  before it covers), its extra variables with secrets masked, and the follow-ups it has
  in turn. Only the direct follow-ups of
  the requested run have a checkbox, and they are all preselected: the ones you leave
  selected start, the ones you deselect do not. The follow-ups listed below a direct
  follow-up are shown for information and start, or not, together with it; deselecting a
  direct follow-up also drops everything below it. A follow-up marked *already in this
  chain*, *chain too long* or *template deleted* has no checkbox and never starts. If the
  whole chain below the run is too large to show (more than 100 entries in total), the
  page says so and approving starts none of them.

Follow-ups start later, when the approved run succeeds, and only on the hosts that run
played on, exactly like follow-ups of a run you start yourself. A request that retries an
earlier run shows the follow-ups that run had planned.

The switch is a choice you make before approving. If someone turns it off or on after an
approval but before the approved run starts, that run fails with a note that what it uses
changed after it was approved, and the assistant has to ask again. Once the approved run
has started, the follow-ups planned at approval start when it succeeds, whatever the switch
says by then.

Approving binds each follow-up to the hosts and variables the page showed, the same way
the run itself is bound. If a follow-up's hosts or variables change before it starts, or
a follow-up was added to a template after the approval, that follow-up fails with a note
that what it uses changed after it was approved, and has to be requested again. A change
to any follow-up the page shows, even one you deselected, before the run itself starts
fails the run.

One limit to keep in mind: after the approved run has started, a change to a follow-up's
playbook or credentials is not caught, and the changed template then runs. An assistant
that may edit job templates could do that. If you do not want it, deselect the follow-up
before you approve, or leave the switch off so that approved runs start no follow-ups. If a template's follow-ups or their
revisions change before you approve, the approval is refused and the page reloads, like
any other change.

## Terraform workspaces

The token dialog has a row "Terraform" with the areas "Terraform: read" (workspaces, their plans and the output of their runs, never a secret value) and "Terraform: request plans and applies" (also ask for plans and for the apply of a reviewed plan, which a person still has to approve). Six tools belong to them: list workspaces, get a workspace, get a plan, get a run's log, request a plan, request an apply. The assistant never approves, never edits a workspace, its schedules or webhooks, or its repository, and never sees a secret value. An assistant token without the Terraform read area gets "not found" for the schedules and webhooks of a workspace, and for its plan and apply runs and their requests: the runs list and the request list leave them out. In a token list the areas appear as "Terraform: read" and "Terraform: request plans and applies".

The assistant's run list filters by status also with `waiting_for_apply` (runs waiting for their workspace's apply), `not_started` (runs that ended without starting) and `active` (queued, claimed, running or cancelling). The filters `waiting_for_apply` and `not_started` need a token with the area "Terraform: read"; without it they are refused. The assistant's template tools show that a template takes its hosts from a workspace (`kind` `workspace`) but name no workspace to a token without that area; the workspace and its sync state show only with it. When it asks for a run of a template that takes its hosts from a Terraform workspace, the request names the workspace and no hosts: naming hosts is refused, and a limit narrows the template's own. The request detail shows the workspace's sync state, and a run of a template that skips runs while its workspace is not in sync cannot be approved until it is. A retry of such a run cannot be asked for: the assistant asks for a run of the template with a limit that names the failed hosts instead.

## Connect Claude Code

Keep the token out of every configuration file and out of the conversation: Claude
Code fetches it with a small command each time it connects (`headersHelper`).

### With the setup script

The Pulsix repository ships `scripts/assistant-mcp.sh` (from the release after
0.1.0-rc.3), which does the steps below for you, for one instance or several. Download
it from the release you run, read it, and make it executable:

```sh
curl -fsSLO https://raw.githubusercontent.com/NoiXdev/pulsix/<release-tag>/scripts/assistant-mcp.sh
chmod 700 assistant-mcp.sh
./assistant-mcp.sh add main https://pulsix.example.org   # asks for the token
./assistant-mcp.sh check main                            # does Pulsix accept it?
```

Each instance gets a name (lowercase letters, digits and `-`) and its own server
`pulsix-<name>`, token and helper. The token goes into the macOS keychain, or elsewhere
into `~/.config/pulsix/<name>.token` (mode `600`). `list` shows the instances set up,
`token <name>` replaces a rotated token, and `remove <name>` takes one out again (revoke
its token in Pulsix as well). Then start Claude Code and run `/mcp`.

### By hand

1. Store the token. On macOS, in the keychain:

   ```sh
   security add-generic-password -a "$USER" -s pulsix-assistant -w
   ```

   (`-w` without a value asks for it, so the token does not end up in your shell
   history.) Elsewhere, put it in a file only you can read, for example
   `~/.config/pulsix/assistant-token` with mode `600`.

2. Create the helper, for example `~/.config/pulsix/assistant-headers.sh`, and make it
   executable (`chmod 700`):

   ```sh
   #!/bin/sh
   token=$(security find-generic-password -a "$USER" -s pulsix-assistant -w)
   # or: token=$(cat "$HOME/.config/pulsix/assistant-token")
   printf '{"Authorization": "Bearer %s"}' "$token"
   ```

3. Register the endpoint for your user, with the helper's absolute path:

   ```sh
   claude mcp add-json --scope user pulsix '{"type": "http", "url": "https://pulsix.example.org/api/mcp", "headersHelper": "/Users/you/.config/pulsix/assistant-headers.sh"}'
   ```

4. Start Claude Code and run `/mcp`: *pulsix* is listed as connected, with the tools
   the token's areas allow.

Claude Code runs the helper only in a folder you have trusted (it asks the first time
you open a folder). In a folder you have not trusted, the token is never sent.

The endpoint is `/api/mcp` on the address you open Pulsix at. Requests from a web
browser are refused there.

If `/mcp` shows *pulsix* as failed with a message about client registration, Pulsix
did not get a token it accepts. Check that the helper prints the token when you run it
yourself, that the folder is trusted, that the token is neither revoked nor expired,
and that assistant access is turned on for the organization.

### Several Pulsix instances

To connect one Claude Code to more than one Pulsix (for example your own and a
customer's), give each instance its own name and keep everything per instance: one
token, one keychain item, one helper and one server entry. The setup script does this
with `./assistant-mcp.sh add customer-a https://pulsix.customer-a.example`. By hand, for
an instance called `customer-a`:

1. Store its token under its own name:

   ```sh
   security add-generic-password -a "$USER" -s pulsix-assistant-customer-a -w
   ```

2. Give it its own helper, `~/.config/pulsix/customer-a-headers.sh` (`chmod 700`),
   that reads that item:

   ```sh
   #!/bin/sh
   token=$(security find-generic-password -a "$USER" -s pulsix-assistant-customer-a -w)
   printf '{"Authorization": "Bearer %s"}' "$token"
   ```

3. Register it under its own server name:

   ```sh
   claude mcp add-json --scope user pulsix-customer-a '{"type": "http", "url": "https://pulsix.customer-a.example/api/mcp", "headersHelper": "/Users/you/.config/pulsix/customer-a-headers.sh"}'
   ```

`/mcp` then lists `pulsix-customer-a` beside your other instances, each with the tools
its own token allows. A helper never reads another instance's token, so each
instance sees only its own. To retire one, run `claude mcp remove pulsix-customer-a`,
delete its keychain item (`security delete-generic-password -a "$USER" -s
pulsix-assistant-customer-a`) and its helper, and revoke the token in that Pulsix.

## What the assistant can read and set

- **Waiting instead of asking again**: when the assistant waits for a job or a request
  to change, it can wait up to 25 seconds per call for the status to move.
- **Searching a job's log**: the assistant can read a job's log for one host, for tasks
  whose name contains a text, for one role, or for some outcomes only (for example
  *changed* or *failed*), and can ask for a list of the changed tasks per host.
- **Values per host**: with *Inventory: write* the assistant can set a host's values in
  a group — the fields the group's schema declares for each host or lets a host
  override — and read a host's values as its runs receive them, with the group each
  comes from. Secret values stay masked; the assistant can keep them but never set
  them.
- **Inventory values an assistant writes are plain text.** Group values, host values
  and field defaults the assistant sets are marked *written by an assistant* and reach
  a run as plain text: Ansible never evaluates them as templates or lookups. They stay
  marked until a person changes the value or chooses **Accept as live** on it in a
  signed-in browser session; saving a form without changing the value keeps the mark.
  The assistant cannot create fields whose names Ansible or Pulsix use themselves
  (`ansible_…`, `pulsix_…`). When an assistant changes such a value, the schedules and
  triggers whose runs would receive it stop until a person reviews the change, as for
  template changes.
- **Which hosts a run reaches, and how.** When an assistant adds a host to a group,
  removes one, moves or renames a group, creates a host that falls into a template's
  hosts, or changes a host's jump host, SSH user, port, credential or zone, the
  schedules and triggers whose runs would reach other hosts, or reach them another way,
  stop until a person reviews the change. An assistant cannot change where a *managed*
  host is reached — its address, or its name while it has no address; a person does
  that. An assistant can test a connection with a password only to a host whose key is
  pinned. Host addresses must be an IP address or a host name.
- **Repositories**: the assistant sees the commit of a repository's last successful
  sync and when it happened.

## Developer area

**Developer** in the sidebar is open to every member and has two tabs:

- **API** opens the API explorer in a new tab and links the machine-readable API
  description. Scripts sign in with an API token: your own under *My account → API
  tokens*, or an organization token an admin creates under *Settings → API tokens*.
- **MCP** shows whether assistant access is on in this organization (admins get a link to
  turn it on), the two addresses an assistant connects to (one for an organization
  assistant token, one for your personal assistant token in this organization) with copy
  buttons, and where to create a token. Below, every tool an assistant can use, grouped
  by the area that unlocks it: what it does; whether it only reads, changes something or
  cannot be undone; whether only a personal token gets it; the minimum role and the
  permissions it needs; and its fields. Tools your role cannot use say what they need,
  for example *Needs Operator or a granted permission: Run templates* for the tools that
  ask for runs: a grant holder's personal assistant token gets them.
  The list comes straight from the server, so it always matches what assistants get.
  Tool texts are in English on purpose: they are what the assistant reads.

Deleting a schedule or a trigger and rejecting a device are marked as irreversible, so
assistants that ask before such actions will ask first.

## Good to know

- Turning assistant access off does not withdraw open run requests: they still need a
  person, who can approve or reject them.
- Revoke an assistant token under *Settings → Organization → API tokens* like any other
  token. The assistant's connection ends with its next call.
- After restoring a backup, pending run requests can be approved again until they
  expire; reject the ones you do not want.

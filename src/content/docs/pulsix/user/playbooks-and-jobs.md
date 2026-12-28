---
title: Playbooks and jobs
description: Connect repositories, define job templates and follow runs live.
sidebar:
  order: 4
---

## Sources

- **Repositories**: connect a Git repository under *Repositories* with an
  SSH key or access token. The URL itself must not contain a username, password or
  token (`https://user:token@host/repo.git` is refused): attach the access token or
  SSH key as the repository's credential instead. A user name in an `ssh://` or
  `git@host:path` URL is fine. A repository saved with a secret in its URL before this
  rule keeps working, but its URL is shown with the secret hidden
  (`https://***@host/repo.git`); saving the form with that shown URL keeps the stored
  one, so enter the plain URL, attach a credential and rotate the old token, which
  everyone who could open the repository could read. Pulsix lists its playbooks — the sync job fetches the
  repository (clone, or update an existing checkout) into the worker's cache; a
  repository's own page shows when it last synced and why it failed, if it did.
  The optional **subfolder** is the directory inside the repository that holds your
  playbooks, written relative to the repository root; leading, trailing and doubled
  slashes and `./` are dropped when you save (`/ansible/` and `./ansible` are stored as
  `ansible`), and `..` is not allowed. **Roles and collections** listed in `requirements.yml`, `roles/requirements.yml` or
  `collections/requirements.yml` are installed for the exact commit a run uses, once
  per commit on each worker, and reused by later runs of that commit; the first run of
  a new commit takes longer, and its log shows `Requirements: installing for commit …`
  (later runs: `Requirements: using the install …`). The playbook's own `roles/` and
  `collections/` still win over installed ones. If the install fails, the run fails
  before the play starts and says why. Give every role a plain `name:`, pin versions
  if every worker should install the same thing, and vendor sources into the
  repository for workers without internet access; the worker needs to reach the
  galaxy server or the git hosts your requirements name. A role's `src` or `name` and a
  collection's `name` or `source` must be strings: write a value that looks like a
  number, such as `1e3` or `0o17`, in quotes, or the file is refused. Private galaxy
  servers are not supported. Besides the manual
  *Sync* button, a repository's *Triggers* action sets up a webhook that syncs it on
  every push from your Git host — see [Webhook triggers](/pulsix/user/webhook-triggers/).

  Every successful sync also **discovers the repository's playbooks** — the YAML
  files under its subfolder that hold a list of plays — and reads the variables each
  one declares, remembering the commit it read. That is what the playbook picker of
  a job template offers, and what a template's [variables](#template-variables) can
  follow. Which files count and how they are read is in the
  [Variable sources reference](/pulsix/reference/variable-sources/). A problem in a
  playbook never fails the sync; it shows up as a warning in the template's preview.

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
  repository. See [Playbook pages](#playbook-pages) below.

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

An administrator can also turn one of your own repositories into a shared one.
Nothing changes for you except that its name, URL, branch and subfolder become
read-only and it can no longer be deleted here; your templates, schedules, runs and
credential stay as they are.

### Repositories used by a Terraform workspace

A repository that a Terraform workspace uses: only an admin changes its url, branch, subpath or credential or removes its git server key pin, and nobody deletes it before the workspace. An operator gets "a Terraform workspace uses this repository, so only an admin changes its url, branch, subpath or credential".

## Playbook pages

Every playbook has a page of its own: click its row under *Playbooks*. The header
shows the playbook's name, whether it is valid, *Unsaved* while you have changes, and
where it comes from — *Editor*, or the repository and branch — followed by how many
plays, tasks and handlers it has and the tags it uses. **Dry run…** opens the *Dry run*
tab (see [Dry runs](#dry-runs)). **Run…** picks one of
the job templates that use the playbook and starts it; it always runs the saved
version, and says so while you have unsaved changes. When no template uses the
playbook yet, it points you to creating one. The **…** menu deletes the playbook,
which is refused while templates still use it.

The page has four tabs:

- **Editor** — a code editor with line numbers, YAML colouring, matching brackets and
  folding. **Tab** and **Shift+Tab** indent by two spaces, **Ctrl+F** (**⌘F** on a Mac)
  searches, and **Ctrl+S** (**⌘S**) saves once the check passes. Because **Tab** indents
  inside the editor, press **Esc** first and then **Tab** to move on to the next
  control. Next to the editor:
  - **Check** shows the problem the check finds, marked on its line where it can
    tell which one, and the reason when a save is refused.
  - **Variables** lists the variables the playbook uses and whether the playbook sets
    them itself (in a play's `vars:`, or a task through `register` or `set_fact`) or
    they need a value from the job template or the inventory. It is a hint: variables
    from `vars_files` are not read, and the panel says so when the playbook has any.
  - **Outline** lists the plays and, under each, its tasks, handlers, roles and
    includes with their line and tags. Click an entry to put the cursor on its line.
    Tasks that run for real even in a dry run (`check_mode: false`, or a value Pulsix
    cannot read in advance) are marked. Includes, imports and roles are listed but not
    opened, and a very long playbook is outlined only in part.
  - **Latest runs** shows the last three runs.

  A playbook from a repository is read-only here: changes come through Git, and the
  next sync brings them in. The editor shows the playbook's text as the repository's
  last sync found it, with the date and commit of that sync above it, and *Check*,
  *Variables* and *Outline* work on that text. *Variables* also says how many
  variables the sync read from the playbook's variable sources. Only the playbook file
  itself is shown, not the files it imports or its roles. When there is no text, the
  page says why: the repository has not been synced yet, the file is over 512 KiB,
  all texts of one sync together are limited to 4 MiB and this one did not fit, the
  file is not UTF-8 text or could not be read (or a limit of the sync left it
  unread), or the file is gone from the repository. A repository synced by a worker older than this version stores no
  texts; sync it again once the workers are updated. When a sync had to leave a
  playbook out, the page keeps the text from an earlier sync and says so.
- **Dry run** — try the playbook without changing anything; see [Dry runs](#dry-runs).
- **Runs** — the runs of the job templates that use the playbook, with the same
  status filter and paging as the run list. A template that was switched to another
  playbook takes its earlier runs with it.
- **Used by** — the job templates that use the playbook, with their schedules and
  webhook triggers. **Create template…** opens a new job template with this playbook
  already chosen.

Leaving the page with unsaved changes asks first; switching tabs keeps them. While
you have not changed anything, the page picks up a newer version someone else saved.

If someone saves the playbook while you have unsaved changes, your save is refused
instead of replacing their version. Your changes stay in the editor, and a notice
says that someone saved it since you started editing:

- **Show their changes** shows what they changed, compared with the text you started
  from;
- **Reload** drops your changes and takes the saved text;
- **Save mine anyway** saves your text over theirs. If they saved yet again in the
  meantime, the notice comes back instead.

Saving through the API works the same way when the request names the version it
started from (the `If-Match` header with the playbook's `ETag`); a request without it
saves as before.

**New playbook** opens a page where you choose where the playbook comes from: write
it in the editor — four starters (an empty play, installing packages, a file from a
template, restarting a service) fill in a skeleton — or choose one from a
repository. After *Create* the playbook's page opens.

### Dry runs

A dry run runs the playbook in check mode: Ansible reports what each task would
change on each host, but changes nothing. Modules that cannot check are skipped.
Tasks marked to run anyway (`check_mode: false`) **do run for real** — the *Dry run*
tab lists them before you start, and the *Outline* marks them. Where the tab cannot
tell (while the outline is loading, for a very long playbook, or for a playbook from a
repository), it says so.

On the *Dry run* tab, choose:

- the **template** — it brings the hosts, credentials and variables, as for a real
  run;
- optionally some of the template's **hosts** (within the template's *limit*, if it
  has one); none runs on all of them;
- optionally **Only these tags**, taken from the playbook; none runs every task;
- **Show differences (diff)**, on by default: each change comes with the difference
  it would make to a file. Differences show the files' contents from the hosts to
  everyone who can read runs; tasks with `no_log` or `diff: false` hide theirs;
- **Check the unsaved draft**, while you have unsaved changes to an editor playbook:
  the dry run then uses the text in the editor instead of the saved version. This
  needs the right to edit playbooks.

**Start dry run** needs the right to run jobs. Below the form, **Latest dry run** shows
the newest dry run of the playbook and follows it while it runs: counts of *ok*,
*would change*, *skipped*, *failed* and *unreachable* over all hosts, then each task
that would change something, per host, with its differences. When the template's
hosts are in several zones, the counts and changes cover all of them. **Open run**
opens the run page.

A dry run needs a worker of this version or newer: an older worker never takes one,
and the tab says so while the dry run waits. A dry run cannot be retried, starts no
follow-up templates and sends no run notifications. While it runs, a schedule of the
same template that skips overlapping runs skips.

The playbook page's Dry run tab works through a job template. For a template that takes its hosts from a Terraform workspace, the form offers no host choice: it says "Runs on the hosts of workspace …'s state; the template's limit still applies." instead. The form asks before the start whether the dry run would wait, and shows the same warning as the run dialog when the workspace is not in sync: the plan to review, who can apply it, and, under "Only the newest run waits", "A dry run started now replaces the older waiting dry run of this template." Under "Skip runs" the warning says the run is skipped and "Start dry run" is disabled. A start the workspace's state refuses meanwhile reads the workspace again and shows what holds now. A dry run waits like any run.

## Job templates

A job template combines a playbook with everything a run needs: the inventory scope
(whole organization, a group, a host list), an optional `limit`, extra variables
(with their own form, see [Template variables](#template-variables)) and a default
SSH credential for hosts that do not carry their own. A template is started with
*Run* in its row on the *Templates* page, or on one host with *Run template…* on the
host's page or in its row of the host list.

*Run* appears in a template's row only when you may run that template: through your role
(operator and above), or through a [permission](/pulsix/user/access-groups/) for all
templates or for that one. If you may run only some templates through a permission, the
*Templates* page has the filter chip **I can run**, which lists just those; *Run
template…* on a host likewise offers only the templates you may run (*No template you
may run.* when there is none).

Each template has its own page: open it from its name on the *Templates* page. The
header shows its playbook, repository and branch, the commit of the last sync and the
hosts it targets, with **Run**, **Dry run** and **Edit**. Its tabs:

- **Overview** — recent runs, the schedules, triggers and follow-ups it starts, run
  requests waiting for it, and who can run it (see [Who can run a
  template](#who-can-run-a-template)).
- **Variables** — the template's variables (see [Template
  variables](#template-variables)).
- **Schedules** and **Triggers** — the template's schedules and webhook triggers, to
  create, change, pause or rotate a secret right there.
- **Runs** — the template's runs, newest first.
- **Notifications** — who is told about the template's runs: a rule per channel, each
  for *All runs* or *Manual runs only*, plus the organization's run rules that also
  apply. See [Webhook and template runs](/pulsix/user/notifications/#webhook-and-template-runs).
- **Settings** — the template's form; **Edit** makes it editable, **Save** or
  **Cancel** ends it. Leaving with unsaved changes asks first. Below it, the card
  **Follow-up runs for people with a run grant**, with its own *Save*: *Run as configured*
  or *Only those they may run* (see [Follow-up runs](/pulsix/user/access-groups/#follow-up-runs)
  under access groups). Operators, admins and owners change it; for everyone else it is
  read only.

A new template is still created from *New template* on the *Templates* page.

**Run** and **Dry run** in the header appear when you may run the template. Someone who
runs it through a permission starts a dry run from the run question, asked as a dry run.

### Who can run a template

The *Overview* tab tells everyone who opens the template, while signed in, who may run it:

- **Owners and admins** see the card **Who can run this**. Its first row is *By role*, for
  example *Owners, admins and operators (5 people)*; below it each access group and person
  with a permission that covers the template, whether it is personal or through a group,
  and whether it applies to all templates or selected ones. **Give run permission…** lets
  a person or an access group run this template: it adds the template to their *Run
  templates*, or gives them that permission for this template. People whose role runs
  every template already are not listed. *Remove from it* takes the template out of a
  selection; when the selection holds only this template, it asks to remove the
  permission. A permission for all templates is changed on its group's or member's page.
- **Everyone else** reads one line: *You can run this template.*, or *You can't run this
  template.* followed by who can, for example *Who can: Alex, Sam (and 3 more) · access
  group Deployers.* Names only, never e-mail addresses. For a template that enrols agents
  a permission holder reads *You can dry-run this template.* with the reason.

### Enrolling agents in a run

A template can **Enrol agents**: switching it on needs the *Agents* permission and a
signed-in browser session. A run of such a template gives each of its hosts that has
no agent yet a token for exactly that host, valid once and for 24 hours, and Pulsix
revokes every token the run did not use as soon as the run ends (and when a run is
started again after a worker was lost).

Only a person decides which hosts get a token:

- Starting or retrying such a run asks first: *Will enrol agents on: …* lists the hosts
  without an agent, and the run starts only with that confirmed list. If the list
  changed in the meantime, you are asked again. Starting it needs the *Agents*
  permission and a signed-in session; API tokens cannot start it.
- A run an assistant asked for shows the same list on its request page, and only an
  approver with the *Agents* permission can approve it.
- Scheduled runs, webhook runs, follow-ups and dry runs never get tokens.

What the playbook receives, for each host that gets a token, as host variables:

| Variable | Value |
|---|---|
| `pulsix_agent_enroll_token` | the host's own token, masked in every log and never stored in clear |
| `pulsix_agent_enroll_tokens` | an empty map, so a per-host map left in your inventory cannot replace the token |

These are inventory host variables, so variables your repository sets for the same
names win over them — in `host_vars/`, in the play's `vars` or `vars_files`, or with
`include_vars`. Leave both names out of your repository so the run's token is used.
Everything else the install needs — the address agents connect to, the server name —
comes from your own inventory variables as before. Tokens a run hands out appear under
*Agents → Pending tokens* while the run lasts. Variables whose names start with
`pulsix_` are reserved and cannot be set in templates, schedules or triggers. The job
page shows how many tokens the run handed out and how many were used.

### Choosing the playbook

The template dialog picks the playbook in two steps. **Playbook source** is either
*Inline playbooks* (the editor playbooks) or one of your repositories; **Playbook**
then lists that source's playbooks. For a repository these are the playbooks its
last sync discovered, each with a short hint: how many variables it declares, *not
read by the last sync* when the playbook could not be read, *left out by the last
sync* when a limit kept the sync from reading it, or *not listed by the last sync*
for a path a template already uses that the sync no longer found. The commit and time
of the last sync are shown below; a repository that has never synced says *Not synced
yet — sync the repository to list its playbooks*. Picking a path for the first time
registers it as a playbook when you save the template.

The extra variables are no longer edited in this dialog: its **Variables** link (and
the *Variables* action of the template's row in the list) opens the template's
variables page.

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

### Taking the hosts from a Terraform workspace

A template has an Inventory card: "Where this template's runs take their hosts from." The "Inventory source" is "Pulsix inventory" (the hosts and groups of the organization, as before) or "Terraform workspace": the run then plays on "All hosts of the workspace's state; the limit still narrows." "Only admins choose a Terraform workspace", and only an admin switches a template back to the Pulsix inventory. Such a template targets all hosts of the state, enrols no agents, and cannot be a template shared by the installation ("A template shared by the installation takes its hosts from the Pulsix inventory."). The card's "While the workspace has unapplied changes" chooses "Only the newest run waits", "All runs wait and start in order" or "Skip runs". The templates list shows the scope as "all hosts of workspace …", and the scope filter offers "A Terraform workspace". See [Workspace as inventory](/pulsix/user/terraform/inventory/).

## Template variables

Every job template has a **variables page**: *Variables* in the template's row, or
the *Variables* link in its dialog. It holds the template's extra variables as a
form — the fields — and the values a run receives. The fields can come from the
playbook itself, so the form follows the playbook as it changes.

Extra variables may not set the connection settings the worker controls, such as
`ansible_connection`, the SSH argument lists, `ansible_ssh_executable`,
`ansible_sftp_executable`, `ansible_scp_executable` and `ansible_ssh_pkcs11_provider`;
a save that sets one is refused.

The page has three parts:

- **Playbook source**: the playbook's path (or *Inline playbook*), the commit and
  time its variables were last read, *Newer commit available* when a read exists that
  this template has not taken in yet (for an inline playbook, *Playbook saved since the
  last sync*, as it has no commits), the **Sync mode**, and **Sync now**. With the
  right to change repositories, **Sync repository** starts a fresh sync of the
  repository and links to its run.
- **Fields**: the same full-width editor as an [inventory group's
  schema](/pulsix/user/inventory-and-variables/#variable-schema), with one more column,
  **Origin**.
- **Values**: the form built from the active fields, where you enter what a run
  receives. **Save variables** saves fields and values together, *Discard changes*
  drops what you have not saved, and leaving the page with unsaved changes asks first.

Above the page, and next to the template's name in the list, badges show what needs
you: *N fields gone from the source — review*, *N changes need review*, *N required
fields have no value*, *N not sent to runs* and *N source fields left out (at most
100)*.

### Where a field comes from

| Origin | Meaning |
|---|---|
| *From playbook* | Read from the playbook and locked to it: a sync keeps it up to date. Its name cannot be changed, and it cannot be deleted, only switched inactive. |
| *Adjusted* | A field from the playbook that you changed in its dialog. A sync keeps your change; the dialog shows *Source says: …* next to each attribute the playbook declares differently, and **Reset to source** gives the field the playbook's version back. |
| *Manual* | A field you added yourself. A sync never touches it — not even when the playbook declares a variable of the same name. |
| *Gone from source* | The playbook no longer declares it. It stays, and behaves as before, until you decide: **Remove** in its dialog, **Keep as manual field**, or *Also remove gone fields* in the preview. |

The field dialog of a field from the playbook says where it was declared — for
example *From argument spec of role web · roles/web/meta/argument_specs.yml:12* — and
shows *Set in playbook* when the playbook already gives the variable a value. Every
field dialog lists under **Used in** the schedules and webhook triggers of this
template whose overrides name the field.

A repeater or object from the playbook is one unit: its sub-fields follow the
playbook and cannot be removed. Changing a sub-field makes the whole field
*Adjusted*; after that you may also add sub-fields of your own to it.

### Linking the variables to the playbook

**Sync mode** decides whether the fields follow the playbook:

- **Off** — the fields are yours alone; the playbook is not read. This is how every
  template starts.
- **Manual** — *Sync now* shows what the playbook changed; nothing changes until you
  apply it.
- **Automatic** — after every successful repository sync (or every save of an editor
  playbook), new fields and changes are applied on their own. Removals and changes
  that need review wait for you.

Changing a linked template's **playbook** in its dialog unlinks the variables from the
old one: an *Automatic* template becomes *Manual*, and the new playbook's variables
are not taken in until you open the preview (*Sync now*) and apply it. The fields and
values stay as they are until then.

Switching from *Off* to *Manual* or *Automatic* opens the preview first, with every
field the playbook declares listed as added: the template is linked only when you
apply it. Switching between *Manual* and *Automatic* changes nothing else; in
*Automatic*, the next sync applies what is pending, or use *Sync now*. Switching back
to *Off* asks first, then turns every field into a manual one: nothing is removed,
and fields and values stay as they are.

Which variables a playbook declares — role argument specs, `vars_prompt`, a sidecar
file next to the playbook, and inline `# pulsix:` markers on any play variable — is
described with every rule in the [Variable sources
reference](/pulsix/reference/variable-sources/). A new field is added **active** when
it is required, has no default and the playbook does not already set it; everything
else is added inactive. After that, the active switch is yours: a sync never changes
it.

A template shared by the installation shows its variables read-only and cannot be
linked; the installation's definition decides them.

### Sync now and the preview

**Sync now** compares the template's fields with the playbook's variables as the
repository's last sync read them — it does not fetch the repository itself; use *Sync
repository* for that. It opens a preview, and nothing changes until you press
**Apply**:

- **Added** — fields new in the playbook, each with the activation it will get. A new
  required field without default that will be active asks for its value right there;
  applying needs it, like saving the values does. A field that comes back over a
  value that was kept and no longer fits — a kept secret under a field that is now
  plain text, for example — is marked **Needs review** with its reason and asks for a
  new value: *Automatic* mode does not add it, your apply does.
- **Changed** — fields from the playbook whose declaration changed, attribute by
  attribute, old → new.
- **Adjusted** — fields you adjusted whose declaration in the playbook changed. Your
  adjustment stays; the preview shows the playbook's new version, which *Reset to
  source* would take.
- **Gone from the source** — fields the playbook no longer declares. They are marked
  gone, never removed, unless you tick **Also remove gone fields** (off by default).
  Their stored values stay either way.
- the number of fields that stay unchanged, and the **warnings and hints** of the
  read, each with file and line — the [note codes](/pulsix/reference/variable-sources/#note-codes)
  explain each one.

A change is marked **Needs review** when it changes the field's type, turns a field
secret or stops it being one, or makes the stored value no longer fit (an enum losing
the stored option, a tighter range or pattern) — or when a limit cut fields from the
source, so the change may only come from the cut. Automatic mode never applies such a
change; you apply it here, and where the stored value cannot be carried over, the
preview asks you to enter it again. Pulsix never encrypts or decrypts a stored value
on its own.

A field is marked gone only when the playbook was read completely. If a role could
not be found, a role name is a template, a playbook file no longer parses, or a limit
was reached, the fields stay as they are and a warning says how many were not
checked.

A template holds at most 100 fields. Fields the playbook declares beyond that are not
added, the preview says how many, and removing gone fields makes room for them on the
next sync.

If the repository synced again while the preview was open, *Apply* answers *The
source changed — preview again*. Applying needs the right to change job templates,
like any other change to a template.

### What a run receives

- The stored values of the **active** fields — nothing else.
- **Defaults are not sent**: the playbook or role applies its own default. The form
  shows the default as a placeholder.
- A secret value stored under a field that is not a secret — which can happen when a
  field's type changes — is never sent to a run. The page names these fields in a
  notice (*Not sent to runs until a value is entered again: …*) and the badge *N not
  sent to runs* counts them; enter the value again to send it. Every secret value a
  run does receive is masked in the run's output.
- A value stored under an **inactive** field, or under a field you removed, stays
  stored (encrypted, if it is a secret) but is neither checked nor sent. Switching the
  field active again, or adding a removed field back under its name, brings the value
  back.
- A field marked gone but not removed yet is still sent while it is active, so a
  change in the playbook alone never changes what a run receives.
- Overrides from schedules, webhook triggers and runs with overrides follow the same
  rule: an override of an inactive field is not sent.
- A required field that an automatic sync added active, without a default, has no
  value yet: the badge *N required fields have no value* says so, and schedules and
  webhook triggers that override extra variables fail validation until you enter
  one — the same failure the role's own argument check would cause at run time.
- A template without any fields sends every stored value, as before.

Saving the template's other settings in its dialog (its name, limit or scope, say) does
not fail because a required variable has no value yet; the variables page still asks
for the value before its own save.

The page lists values that are kept but not sent as *Stored but not sent: …*. To
discard one, switch the field active (or add it back under its name), clear its value
and save; then switch it inactive or remove it again.

### Concurrent changes

If someone else saved the template, or an automatic sync applied the playbook's
variables, while you had the variables page open, your save is refused and the page
offers *Reload*; your unsaved changes on that page are dropped. The template dialog
offers *Reload* as well, and there it keeps what you changed and takes in everything
else.

## Running and following a job

Every action that starts a run — *Run* on a template, a playbook or a host, *Retry
failed*, a schedule's *Run now*, a webhook trigger's collected run — first asks
**Start …?** and shows what will run: the template and playbook, the hosts, the hosts
that get an agent, and the follow-ups. Choose:

- **Start run** — the real run.
- **Start as dry run** — the same run in check mode: it reports what would change and
  changes nothing, except tasks marked to run anyway (see [Dry runs](#dry-runs)). A dry
  run starts no follow-ups and installs no agent. A schedule's dry run is not counted as
  a run of the schedule and sends none of its notifications; a trigger's dry run leaves
  the collected run waiting, and it still starts at its time.
- **Cancel** — preselected, so pressing Enter never starts anything.

Ad-hoc commands have no dry run: a command would simply be skipped, and *Run command*
says so above its buttons, beside the dry run's flask icon. Repository-sync triggers have
none either.

After *Start run* the run page opens. Its header names the run by its short id, with
its status beside it and the kind and template under it. The actions sit at the
header's end (right under the title on a phone), and the facts follow on one line:
zone, worker, what triggered it (a schedule links to it), when it started and finished,
the run group and, where the run checks out a fixed commit, that commit with a copy
button. Notices about the run's start show in the header as well: a run waiting for a
worker that can check out its commit, a run waiting for a Terraform apply or one that
did not start, and who started a run anyway. An error and the warnings of a cancelled
run show under **Result**. The actions are
*Cancel run* while the run is live and *Retry failed* once it has ended. *Retry failed*
appears for whoever may run the run's template; *Cancel run* and *Do not start follow-ups*
for operators and above, and for someone who started the run through a
[permission](/pulsix/user/access-groups/) on its template. A run without a template
follows the role alone.

The page is split into sections. A menu beside them lists them and marks the one you
are reading; in a window narrower than 1280 pixels the page is one column and the menu
is a single button above the sections. A link to a section, such as one ending in
`#log` or `#changes`, opens the page at that section. A [dry run](#dry-runs) shows a
**Dry run** banner above the sections, with the tags it was limited to, whether
differences are shown and whether it checked an unsaved draft; what it would change is
listed under **Changes**. The sections are:

- **Result**: a table with one row per host and the number of its *ok*, *changed*,
  *failed*, *unreachable* and *skipped* tasks (a dot for none). Press a column heading
  to sort by it; pressing again reverses the order, so the hosts with the most failed
  tasks come first after two presses,
- **Changes**, when tasks reported differences (a dry run with *Show differences*, or a
  task of a real run that reports its differences): one entry per host and task, the first one open, each
  with a *Unified* | *Split* switch and the unchanged lines folded. The section menu
  shows how many there are,
- **Run group**, when the run has siblings started by the same trigger, with a link to
  each,
- **Event log**: the live log, one line per event with its line number, its time and
  the state, host and task, the task two spaces after the host. The time is in UTC, like
  the *Started* and *Finished* facts. The whole line takes the colour of its state: green
  for ok, amber for changed, red for failed and unreachable, muted for skipped. Output
  follows as muted lines indented under the host, and a run that was handed out again
  shows each attempt under its own heading. Until the first event arrives, the section
  says *No events yet.*
  Every secret the run used is replaced by `[redacted]`
  ([details](/pulsix/admin/security/#run-logs); values Ansible itself masks, such as vault
  values, show as `$REDACTED$`). The log scrolls in its own box on a dark background in
  both colour modes, and it comes last because it grows. Above it, a search field finds
  text in the log, shows how many lines match and steps to the next and previous one;
  the buttons beside it copy the whole log and download it as `run-<short id>.log`. While the
  run is live the log follows the newest line; scroll up to read back and following
  stops. **Follow** turns it on again, and **Jump to latest**, which counts the lines
  that arrived meanwhile, takes you to the end,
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
log shows each attempt separately. The same happens when Pulsix cannot prepare a job
because its database is briefly unavailable: the run shows as queued again and is
handed out anew after a short wait (30 seconds at first, longer on each further try). After the configured number of attempts the job fails
with an explanation instead of being retried forever; when the database was the
cause, the explanation says so.

Template variables of type *secret* are stored encrypted and shown only as *stored*;
leaving such a field unchanged when you save the variables keeps the stored value.

Runs are kept for the configured [retention](/pulsix/admin/configuration/retention/)
period and listed under *Runs*. The head of the page has two tabs, **Runs** and **Run
requests**; the second shows how many requests wait for a decision (see [Approve a
run](/pulsix/user/assistant-access/#approve-a-run)). The list names each run's template
and zone. A whole row opens the run, and its **⋯** menu has *Open* and, for a run that
is queued or still running, *Cancel run*; for an admin, a run that waits for a Terraform
apply also offers *Start anyway…*. *Status* and *Kind* are pickers in the filter bar;
**+ Filter** adds what started a run — by hand, a schedule (then also which one), a
webhook, a follow-up or Pulsix itself — the template, and the mode: *Dry runs* or *Real
runs*. Every filter that is set shows as a pill whose cross removes it, and *Reset filters*
clears them all. Dry runs carry a *Dry run* badge. You can also filter by host: the
*Runs* section of a [host's page](/pulsix/user/hosts/#runs-for-a-host) links to the runs
that targeted that host, shown as a removable *Host: name* pill that works together with
the other filters. After a host is deleted, filtering by it lists nothing; its runs stay
in the unfiltered list. Like every list, the runs list keeps its filters in the address
(see [Working with lists](/pulsix/user/working-with-lists/#search-and-filters)). On a
phone each run is a card.

### Cancelling a run

*Cancel run* stops the run on the worker. The playbook is asked to stop and given a few
seconds to finish what it is doing; whatever it has not ended by then is ended along
with everything else the run started on the worker. The job becomes **cancelled**,
the live log stops, and Pulsix starts nothing new on any host.

Stopping a Terraform apply asks first, because it can leave resources half made and the
state locked: on the run page while the apply runs, and in the list's **⋯** menu for
every apply that has not finished yet, since a row's status can be a moment old. The
question stays open while the stop is sent and shows a refusal inside it. See [Stopping
an apply](/pulsix/user/terraform/plans-and-applies/#stopping-an-apply).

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

### Runs that wait for a Terraform workspace

A run of a template that takes its hosts from a Terraform workspace can wait for that workspace's apply. The run dialog says so before the start ("This run waits until the open changes of workspace … are applied.", with "Open plan" and "Can apply: …"), and its start button reads "Start and wait". A waiting run shows the status "Waiting for apply"; a run that ended without starting shows "Not started" and the reason ("replaced by a newer run", "skipped while the workspace had unapplied changes" or "waited 24 h for an apply"), and its status is cancelled underneath. The status filter of the runs list offers "waiting for apply" and "not started". An admin can start a waiting run with "Start anyway…" and a note. The run page shows under "Inventory" the workspace and, once the run read it, the state serial. "Retry failed" on such a run starts a new run of the template limited to the failed hosts' names. See [Workspace as inventory](/pulsix/user/terraform/inventory/).

## Ad-hoc commands

*Run command* — on the *Runs* page, or on a managed host's page and in its row of the
host list — runs a single shell command against the managed hosts you pick in the
dialog, without a playbook or a template — useful for a one-off check or
fix. Find the hosts by typing part of their name: the picked hosts show as chips in the
field, each host's zone at the end of its line, and the count of picked hosts under it.
When more hosts match than the list shows, the field says so; type more to narrow it. A
host that its Terraform state no longer lists is shown but cannot be picked, with
*Removed from Terraform* under its name. A missing host or command is pointed out at its
field when you press *Start run*. The run streams to the same run page as a template
run, with the same per-host results. The command is entered in the same code editor as
playbooks.

## Where a job runs

A job runs on a worker of the zone the target hosts belong to. A template that spans
zones is split into one job per zone automatically.

## Follow-up runs

A job template can name **follow-ups**: other templates that Pulsix starts by itself when
a run of this one succeeds. Set them in the template dialog under *Follow-ups on
success* — up to ten, started in the order you list them. The typical use is a
playbook per feature, where the second must only run on hosts the first has already
settled.

- **Only a fully successful run starts them.** A run that failed on one host of five
  starts no follow-up at all, and neither does a cancelled run.
- **Hosts.** A follow-up runs on *its own* scope and limit, narrowed to the hosts the
  first run actually ran on — the hosts in its result, not every host it was aimed at.
  A host the first run never reached (left out by a limit or by the playbook's own
  host pattern, or unreachable) gets no follow-up, and nothing else is passed on: no
  variables, overrides or results. If no host of the follow-up's scope is among them,
  the follow-up is skipped.
- **Waiting.** If a run of the follow-up template is still active when the follow-up
  is due, it waits and starts as soon as that run has ended.
- **Chains.** A follow-up can have follow-ups of its own: at most ten runs in a row,
  the first one included. After that, the next follow-up is skipped with *the chain
  is too long*. Saving a template whose follow-ups would lead back to itself is
  refused and names the loop, for example *follow-ups would form a cycle: a → b → a*.
  The run dialog's choice of follow-ups only refuses the template itself: a loop
  through other templates is accepted when the run starts and stopped while the chain
  runs, where the template that would come round again is skipped with *the template
  is already in this chain*.
- **Deleting.** A template that another template names as a follow-up cannot be
  deleted; the refusal lists the templates (*this template is a follow-up of: …*).
  Remove it from their follow-ups first.

When you start a run by hand, the run dialog shows the template's follow-ups
preselected. Deselect some or add others, and the change applies to this run only; the
template keeps its own list. Schedules and webhook triggers always use the template's
list, and editing a template does not change the follow-ups of a run already under way.

A run that an assistant requested starts follow-ups when you approve it only if your organization allows that; see [Assistant access](/pulsix/user/assistant-access/).

Someone who runs a template through a [permission](/pulsix/user/access-groups/) rather
than their role may change the follow-ups in the run dialog, but each one left must be a
template they may run, or the run is refused. Whether the template's own follow-ups
start for them is the template's setting *Follow-up runs for people with a run grant*;
see [Follow-up runs](/pulsix/user/access-groups/#follow-up-runs) under access groups.
Under *Only those they may run*, *Run without follow-ups* starts the run, or the retry,
without any.

On the run page, a follow-up's own run says *Follow-up of* and links to the run that
started it, and its trigger is *Follow-up*. The **Follow-ups** section of the first
run lists each follow-up with its state — *Waiting* until the run ends, then *Started*
with a link to its run, or *Skipped* or *Dismissed* with the reason, such as *the run
failed*, *none of the hosts is in this template's scope* or *every host is in a
maintenance window*. If the follow-up's template is still running when the follow-up
comes due, it shows *Due* with the reason *waiting for the active run of …* until that
run ends. While a run is live, **Do not start follow-ups** in its header drops the
ones still waiting, after asking first; follow-ups already started are ordinary runs and are cancelled
like any other.

*Retry failed* on a run that had follow-ups starts those follow-ups, once the retry
succeeds, on the hosts the retry ran on. The hosts that succeeded the first time get
the follow-up at the next regular run.

A follow-up of a scheduled run follows that schedule's
[maintenance guard](/pulsix/user/schedules/#follow-ups) and notifications; a run
started by hand or by a webhook ignores maintenance windows, as it does without
follow-ups.

### Templates that take their hosts from a Terraform workspace

A template that takes its hosts from a Terraform workspace chains only with templates of the same workspace, and only while that workspace allows follow-ups (its "Allow follow-ups" switch, which an admin turns on). Such a follow-up runs on the hosts the run before it played on, by their names in the state, as far as they are still in the state. A template of the Pulsix inventory never chains with one that reads a workspace, in either direction, and templates of two workspaces never chain.

The follow-up picker offers only templates that may be chained, and says why:

- on a template of the Pulsix inventory: "Templates that take their hosts from a Terraform workspace cannot be chained with this one.";
- on a template of a workspace that allows follow-ups: "Follow-ups run on the hosts this template played on, as named in the workspace's state.";
- on a template of a workspace that does not: "Workspace … does not allow follow-ups. An admin turns this on in the workspace's Automation settings."

A follow-up set before is kept and marked "Inactive while the workspace does not allow follow-ups" while the switch is off, or "Cannot be chained with this template's inventory" when the template's inventory changed. A save or a start with a follow-up that may not be chained is refused, for example with "… and … cannot be chained: one takes its hosts from a Terraform workspace and the other from Pulsix's inventory". The same picker of the run dialog follows the same rule. See [Workspace as inventory](/pulsix/user/terraform/inventory/#follow-ups).

## Automating a run

Besides starting a run by hand, a job template can run on its own timetable — see
[Schedules](/pulsix/user/schedules/) — or on an incoming webhook from your Git host
or another tool — see [Webhook triggers](/pulsix/user/webhook-triggers/). The run
page names what started a run (*Manual*, *Schedule*, *Webhook* or *Follow-up*), and a
scheduled or webhook-triggered run links back to what fired it. To start one run from
the success of another, see [Follow-up runs](#follow-up-runs).

:::note[Availability]
Repositories, templates, live runs, ad-hoc commands, schedules and webhook triggers
ship with v0.2.
:::

## Terraform run requests

A request has two new kinds, "Terraform plan" and "Terraform apply", which an assistant asks for. The request page shows the workspace, the plan and what an approval does: "Approving starts a plan of this workspace. A plan changes nothing; it shows what an apply would do." or "Approving applies the plan below to the real infrastructure." The approver needs the right to run jobs, and for a plan that deletes or replaces also the permission to apply such plans on that workspace. An approval is refused when the plan changed since the page was opened ("The plan changed since you opened this page. Reload to see the current plan, then decide again."), when a Terraform run of the workspace is queued or in progress, or when the workspace no longer exists. A viewer who holds only a plan grant cannot approve a request of their own assistant; a person with the right to run jobs approves it.

A request for a run of a template that takes its hosts from a Terraform workspace shows the section "Inventory", with the "Workspace" and its "State", in place of a host list: "The run takes its hosts from the workspace's state when it starts." The workspace is part of what the approver approves; its state is shown as it is now. Approving a run of a template that skips runs while its workspace is not in sync is refused as long as it is not, with the workspace and its plan linked. An approved run may wait for the apply like any run, and the approver and the person behind the requesting assistant are told when it waits or does not start.

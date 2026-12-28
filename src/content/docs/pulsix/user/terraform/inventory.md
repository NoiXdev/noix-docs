---
title: Workspace as inventory
description: Run a job template on the hosts that a Terraform workspace's state describes, and know what happens to a run while the workspace has changes that are not applied.
---

A job template can take its hosts from a Terraform workspace instead of the Pulsix inventory. Your Terraform code describes the hosts with the `ansible_host` and `ansible_group` resources of the `ansible/ansible` provider; when a run of the template starts, a worker reads the workspace's state and plays on exactly those hosts. Runs wait while the workspace has changes that are not applied, so a playbook never runs against a state that is about to change.

## Choosing a workspace on a template

The Inventory card of a job template ("Where this template's runs take their hosts from.") has the "Inventory source" "Pulsix inventory" or "Terraform workspace". With "Terraform workspace", pick the workspace under "Workspace" ("Choose a workspace…"). The run then plays on "All hosts of the workspace's state; the limit still narrows." The templates list shows the scope as "all hosts of workspace …", and the scope filter offers "A Terraform workspace".

- "Only admins choose a Terraform workspace." The workspace's state decides where a playbook runs with the template's credential, so choosing a workspace, choosing another one and switching the template back to the Pulsix inventory all need an admin. A save that leaves out the inventory source keeps the one the template has.
- The template's scope is always all hosts of the state; use the limit to narrow. A scope of hosts or a group is refused, and so is agent enrollment: it works on Pulsix hosts only.
- "A template shared by the installation takes its hosts from the Pulsix inventory."

The card also holds the policy "While the workspace has unapplied changes"; see [Waiting for an apply](#waiting-for-an-apply).

## The ansible_host and ansible_group resources

Pulsix reads the managed resources of type `ansible_host` and `ansible_group`, in every module and every instance (`count` and `for_each` included):

- `ansible_host`: its `name`, its `groups` and its `variables`;
- `ansible_group`: its `name`, its `children` (groups inside it) and its `variables`.

```hcl
terraform {
  required_providers {
    ansible = {
      source = "ansible/ansible"
    }
  }
}

resource "ansible_host" "web" {
  count  = 2
  name   = "web-${count.index + 1}"
  groups = ["web"]
  variables = {
    ansible_host = aws_instance.web[count.index].private_ip
    app_role     = "frontend"
  }
}

resource "ansible_group" "web" {
  name = "web"
  variables = {
    http_port = "8080"
  }
}
```

A group that a host or a group names but no `ansible_group` defines exists without variables. `ansible_playbook` resources, data sources and every other resource type are ignored: Pulsix runs the template's playbook, never one the state names.

The state is read as the provider writes it in versions 1.1.0 and 1.5.2 (resource schema versions 0 and 1). A resource of another schema version fails the run ("… has schema version …, which Pulsix does not read") instead of being guessed at; a provider release that changes the schema needs a Pulsix release that reads it.

A run fails before Ansible starts when the state cannot be used. The reason names at most a resource address, never a value of the state:

- "the workspace has no state yet; apply it first";
- "the state holds no ansible_host resource";
- "the state is encrypted with OpenTofu's state encryption; Pulsix cannot read it" (see [Encrypted states](#encrypted-states));
- "the workspace's state is larger than the 512 MiB the worker reads";
- "could not read the workspace's state from its bucket", with what the bucket answered;
- "not an OpenTofu state Pulsix can read", with what was wrong.

## The address of a host

A host's address is its `ansible_host` variable when that is a non-empty string, and its name otherwise: an `ansible_host` that is empty or `null` means the name. An `ansible_host` that is not a string (a number, a list, `true`) fails the run, naming the resource.

An `ansible_host` must be an IP address or a host name (letters, digits, dots and hyphens), the rule Pulsix applies to every host address; anything else fails the run, naming the resource. Every address, the host's name included where it has no `ansible_host`, also fails the run when it:

- is a loopback or unspecified address, `localhost`, `ip6-localhost`, `ip6-loopback`, a name ending in `.localhost` or any name ending in a dot, because it would play on the worker itself;
- is written in a numeric shorthand form that is not a plain IP address, such as `127.1`, `2130706433`, `0x7f000001` or `0177.0.0.1`: the worker's resolver reads such forms as an address, so they are refused whatever address they stand for;
- starts with `pulsix-` in any case, because the worker's run uses such names for the zone's jump hosts.

`ansible_ssh_host`, which Ansible would prefer over `ansible_host`, is refused. The address is checked as it is written, and no rule can cover DNS: a host name that resolves to the worker itself, or to any other address, through DNS is not caught.

## Names and variables

Host and group names become inventory names, limit patterns and SSH aliases, so they are held to a form:

- A host name has "letters, digits and . _ : -, starting with a letter or digit, at most 253 characters". It may not be `localhost`, `127.0.0.1` or `::1`, may not start with `pulsix-`, and may not be the name of a group (one the state defines or names), `all` or `ungrouped`: Ansible would read such a name as the group.
- A group name has "letters, digits, _ and -, not starting with a digit or -, at most 128 characters, and not all, ungrouped or _meta". Group and child names may not be `localhost`, `127.0.0.1` or `::1`, and may not start with `pulsix-`: a state with such a group fails its runs, with "… names a group whose name is reserved (localhost, 127.0.0.1, ::1 and names starting with pulsix-)", naming the resource.
- Two resources may not give the same host name or the same group name, and a group may not contain itself through its children.

A state may not set the variables that decide how Pulsix connects or that Pulsix sets itself. A host or group that sets one fails the run ("a variable Pulsix does not accept from a state"), naming the resource but not the variable. Names are compared in any case:

- `ansible_connection`, `ansible_host_key_checking`, `ansible_ssh_host_key_checking`, the SSH argument lists `ansible_ssh_args`, `ansible_ssh_common_args`, `ansible_ssh_extra_args`, `ansible_scp_extra_args` and `ansible_sftp_extra_args`, `ansible_ssh_executable`, and `ansible_ssh_pulsix_common_args`, which the worker sets itself;
- the login: `ansible_password`, `ansible_ssh_pass`, `ansible_ssh_password`, `ansible_private_key_file`, `ansible_ssh_private_key_file`, `ansible_private_key`, `ansible_ssh_private_key` and the passphrases `ansible_private_key_passphrase` and `ansible_ssh_private_key_passphrase`. The login is the template's credential, nothing else;
- the transfer programs and their settings: `ansible_sftp_executable`, `ansible_scp_executable`, `ansible_ssh_transfer_method`, `ansible_sftp_batch_mode`, and `ansible_ssh_pkcs11_provider`;
- `ansible_ssh_host` (see above);
- every name starting with `ansible_paramiko_`, `pulsix_` or `__ansible`.

A value may not hold an object key starting with `__ansible` at any depth, and may nest at most 32 levels.

Give the variables of hosts and groups names that are valid identifiers: letters, digits and `_`, not starting with a digit. Ansible still loads another name, such as one with a hyphen or a dot, with a deprecation warning in the run's log, and a later Ansible release refuses it.

The login works as for a host of the Pulsix inventory: the template's credential, and its user on every host that sets no `ansible_user` of its own. A host's own `ansible_user` and `ansible_port` in the state stand; without an `ansible_port` on the host or its groups the SSH default port is used. An `ansible_user` set on a group does not win over the template's user, because the template's user is set on each host and a host's variable beats a group's. Set the user on the host when it must differ.

The template's credential is offered to every address the state names. Prefer a key credential, and give apply rights on the workspace only to people you would give that credential to.

## Values are not templated

Every string from the state reaches Ansible marked as unsafe text, `ansible_host` included: a value that contains `{{ … }}` or `{% … %}` is passed on as it is written and never evaluated. Whoever can apply to the workspace writes the state, and this keeps them from running template code on the worker through a value. A playbook that needs a templated value builds it in its own variables.

## Sensitive values

Every string and every number at a path the state marks sensitive (the provider's `sensitive_attributes`; a sensitive `variables` marks all of its values) is added to the run's mask list: an occurrence in the run's log is masked, as the template's secrets are, and the usual encodings (base64, URL, JSON escaping) are masked too. Values shorter than four characters and the values `true` and `false` are not masked, and a value a task hashes, slices or otherwise transforms is not caught. No value of the state appears in a failure reason or in a notice.

Pulsix checks a webhook's payload mapping and a run's extra vars against the secrets of the playbook and its repository. The state is read on the worker when the run starts, so that check does not know the state's sensitive values: a mapped variable or an extra var with the name of a variable the state marks sensitive replaces that value for the run. Give mapped variables and extra vars names the state does not use.

## Encrypted states

A state encrypted with OpenTofu's state encryption is refused: the run fails with "the state is encrypted with OpenTofu's state encryption; Pulsix cannot read it". Pulsix reads the state object from the bucket directly and does not decrypt it.

## Where the run goes

A run of the template goes to the workspace's zone. It is one run in that zone, whatever networks the hosts are in: the zone's workers claim it, and when the zone has a jump host every host is reached through it, with its pinned key where the jump host has one. The state cannot name its own jump host, since `ansible_ssh_common_args` is refused.

The worker reads the state with the workspace's "S3 state backend" credential, as its own account. The play runs as the separate play account and never holds that credential, and the credential is never written into the run's files.

The run page shows the source under "Inventory": "workspace …" while the run waits, and "workspace …, state serial …" once it has read the state, so you can tell which version of the state the play used.

## Workers

A run that reads a state needs a worker of this release with the play-uid separation in place: `PULSIX_WORKER_PLAY_UID` is set, and the setuid helper that reaches the play account answers at the worker's start. See [Workers for Terraform](/pulsix/user/terraform/workers/). OpenTofu and `PULSIX_MAX_CONCURRENT` at 1 are not needed for these runs, only for plans and applies.

The Workers page has no column of its own for this: a worker whose Terraform column reads "Play-uid separation off" or "The play-uid helper did not answer" cannot take such a run. The column shows one reason only: "Terraform turned off on this worker" and "Runs more than one job at a time; keep PULSIX_MAX_CONCURRENT at 1" say nothing about whether the worker can take such a run. Workers of older releases and workers without the separation never get one. Until a worker of the zone can take it, the run stays queued; upgrade the workers of the zone together with the manager.

## Waiting for an apply

A run starts only while its workspace is "In sync". While the workspace is "Unchecked" (never planned), "Changes pending", "Applying" or "Apply failed", a run of the template is queued and waits, and its status reads "Waiting for apply". The status "Locked" can show on top of any status, "In sync" included: whether a run waits follows the status underneath it. When the workspace becomes "In sync" (an apply succeeded, or a plan found no resource change), the waiting runs start and read the state as it is then. The check is made again right before a run starts, so a run never starts on a workspace that left "In sync" a moment earlier.

The policy "While the workspace has unapplied changes" on the template's Inventory card decides what happens to runs started meanwhile:

- **"Only the newest run waits"** (the default). A run started while the workspace is not in sync replaces the older waiting runs of the template, and when the workspace leaves "In sync" with several queued runs of the template, only the newest stays. A replaced run ends "Not started: replaced by a newer run", with "Open the newer run". Only runs with the same limit replace each other: a run with another limit (a retry of failed hosts, a run started with a limit) waits beside the full run, so no host is dropped without a run that covers it.
- **"All runs wait and start in order"**. Nothing is replaced; the runs start one after another once the workspace is in sync.
- **"Skip runs"**. No run is started while the workspace is not in sync. A start from the run dialog is refused; a schedule records the occurrence as `skipped_not_in_sync`, and a webhook call is answered skipped with `skipped_not_in_sync` in the delivery log. A run already queued when the workspace leaves "In sync" ends "Not started: skipped while the workspace had unapplied changes".

**Dry runs** wait like any run. Under "Only the newest run waits" a dry run replaces only an older dry run of the template, never a real run, and a real run never replaces a dry run.

**Schedules and webhooks.** A waiting run counts as an active run of the template. A schedule with "Skip when a run of this template is still active" skips every occurrence while a run waits, and a webhook whose "If a run is active" is "skip" skips every call. Untick the schedule's box and set the webhook to "queue another run": under "Only the newest run waits" each new run then replaces the waiting one, and the newest runs once the workspace is applied.

## What a person starting a run sees

The run dialog asks before the start whether the run would wait. When the workspace is not in sync it shows a warning:

- "This run waits until the open changes of workspace … are applied." or, for a workspace that was never planned, "This run waits until workspace … has been planned once.";
- the plan to review, "Open plan: … changes, … of them delete, replace or forget";
- who may apply it, "Can apply: …", with at most five names and "and … more";
- under "Only the newest run waits", when the start would replace a waiting run, "Starting it for real replaces the older waiting run of this template." for a real run and "A dry run started now replaces the older waiting dry run of this template." for a dry run. A waiting run with another limit is not replaced, so the line shows only when one with the same limit waits.

The start button reads "Start and wait". Under "Skip runs" the dialog says "This run is skipped while workspace … has open changes." (or "This run is skipped while workspace … has not been planned.") and the start is disabled. When the workspace changed meanwhile and the start is refused, the run dialog reads the workspace again and shows "This run is skipped while workspace … has open changes." in place of the start. Retry failed, a schedule's and a webhook's "Run now", the playbook page's dry run and the approval of a run request say instead "Nothing started: the template skips runs while workspace … has unapplied changes.", with the plan linked. The dialog is advice: the rule is checked again when the run is queued and when it starts.

While a run waits, the runs list and the run page show "Waiting for apply" with "… has unapplied changes", "Open plan" and "Can apply: …" ("… has not been planned yet" and "Open workspace" for a workspace that was never planned). A run that ended without starting shows "Not started" and the reason: "replaced by a newer run", "skipped while the workspace had unapplied changes" or "waited 24 h for an apply". The status filter of the runs list offers "waiting for apply" and "not started".

## What a person is told

Two personal notifications, which each member can switch per channel in the notification matrix, tell the people behind a run:

- "Run waits for an apply": "… waits for an apply of …", followed by who can apply. It is sent once when the run starts to wait, at its start or when the workspace leaves "In sync" while the run is queued.
- "Run did not start": "… did not start: …" with the reason, "replaced by a newer run while … waits for an apply", "skipped while … has unapplied changes" or "waited 24 h for an apply of …".

They go to the people the matrix names: "A run you started, asked for, approved, scheduled or set a webhook up for, or a follow-up of such a run". That is the member who started or retried the run, the member who approved a run request and the person behind the requesting assistant, the creator of the schedule or the webhook, and for a follow-up the people behind the run that started the chain. Each is told only while they may still see runs. Both are on in the app by default and off for e-mail and push. Dry runs are told like real runs.

A template's channels hear about runs that ended without starting through the category "not started" of the template's notification rules, under the rule's choice of manual runs or every run. Waiting is told personally only: on a channel it would repeat for every scheduled run while the workspace waits. Dry runs send no channel message.

The people who may apply are told as well: when a run starts to wait for a plan nobody was told about yet, the workspace's "Terraform plan waits for an apply" notice goes out with the reason "Ansible runs wait for this plan to be applied".

The workspace's "A run failed" event and the personal "Terraform run failed" notice are about the workspace's own plans and applies; see [Automation](/pulsix/user/terraform/automation/#notices). A failed Ansible run of a template that reads the workspace is told like every run: through the template's notification rules and the personal "Run failed" notice.

## Start anyway

An admin can start a waiting run without the apply: "Start anyway…" on the run, or in the run's **⋯** menu on the *Runs* list, signed in to the web interface. The dialog "Start this run anyway?" shows, above the note, "The run starts without waiting for the apply and reads the hosts of the state as it is now. The note goes into the audit log." and asks for a "Note" ("3 to 500 characters: why the run cannot wait for the apply.").

The run page then shows "Started anyway by … — …" with the note, and the activity log records `POST startJobAnyway` with the note. A run started anyway is no longer replaced and does not expire. "Start anyway…" is offered only while the run waits; if it stopped waiting meanwhile, the dialog says "This run no longer waits for an apply. The page shows what it does now."

## After 24 hours

A run waits at most 24 hours, counted from when it was created (the "Waiting since" of the Waiting runs tab). Then it ends "Not started: waited 24 h for an apply", and the people behind it are told. Start it again once the workspace is applied.

## Host keys

Runs of a template that takes its hosts from a workspace do not pin SSH host keys: each key is accepted for that one run, as for a Pulsix host whose key is not pinned yet, and nothing is kept for the next run. This holds for a host that Pulsix also monitors or manages as a [host from Terraform](/pulsix/user/terraform/hosts/) too: its pinned key is used by runs of templates that use the Pulsix inventory, not by workspace-inventory runs. The zone's jump host keeps its pinned key. Give the hosts a network path that you trust, for example behind the zone's jump host.

## Retrying failed hosts

"Retry failed" on a run of the template starts a new run of the template limited to the hosts that failed or were unreachable, by their names in the state. The new run reads the state when it starts, waits like any run, and stays within the template's limit as it is now: a failed host that the template's limit no longer covers is left out. The retry is refused when it cannot be limited that way:

- "host … cannot be named in a limit; start the template with a limit instead": a host name that holds a character Ansible reads as a pattern (such as `:`), or `all` or `ungrouped`;
- "the template's limit … cannot be narrowed to the failed hosts … in one limit; start the template with a limit instead";
- "the template no longer takes its hosts from the workspace this run read; start a new run of it instead of a retry".

A retry of a run made before the template switched to a workspace is refused too: "the template takes its hosts from a Terraform workspace now; start a new run of it instead of a retry".

An assistant cannot ask for a retry of such a run; it asks for a run of the template with a limit that names the failed hosts.

## Maintenance windows

Maintenance windows apply to hosts of the Pulsix inventory. A template that reads a workspace has none, so no window holds its runs: not a window on hosts or groups, and not a window for the whole organization. A schedule's "When a targeted host is in a maintenance window" has no effect for it: "Skip the run" never skips and "Leave those hosts out" leaves none out. The schedule editor says "This template takes its hosts from a Terraform workspace; maintenance windows do not apply to them."

## Deleting a workspace

A workspace that a template reads cannot be deleted: "… templates take their hosts from this workspace; switch them to Pulsix inventory first". Nor can a workspace that queued or running Ansible runs read, waiting runs included: "… runs that read this workspace are queued or running; cancel them first". Switch the templates to the Pulsix inventory and cancel those runs, or let them finish, before you delete the workspace. A workspace that has hosts from Terraform that are not marked removed cannot be deleted either; see [Hosts from Terraform](/pulsix/user/terraform/hosts/#deleting-a-workspace-with-hosts).

## The Waiting runs tab

The workspace's "Waiting runs" tab lists the runs that wait for it, oldest first, with "Run", "Template", "Started by" (how the run was started, with the schedule or webhook that started it), "Waiting since" and "Policy". It needs read access to the workspace and the right to see runs. While runs wait, the callout at the top of the workspace counts them ("2 Ansible runs are waiting.") and links the tab with "Show waiting runs".

## Run requests and the assistant

An assistant can ask for a run of such a template. The request page shows the section "Inventory" with the "Workspace" and its "State" in place of a host list: "The run takes its hosts from the workspace's state when it starts." A request may not name hosts; a limit narrows the template's own. Approving a run of a template under "Skip runs" while its workspace is not in sync is refused, with the workspace and its plan linked; an approved run waits like any run. The workspace's name is part of what was approved: renaming the workspace while an approved run still waits fails that run when it would start ("changed after approval"), and the run must be asked for and approved again.

## Follow-ups

A workspace's "Allow follow-ups" switch on its Automation card ("Job templates that take their hosts from this workspace may start each other as follow-ups. A follow-up runs on the hosts the run before it played on.") is off by default, and "Only admins can turn follow-ups on or off". It is no setting that a plan depends on: turning it on or off leaves a plan that waits for an apply appliable.

**While it is on**, templates that read the same workspace may be follow-ups of each other. A follow-up runs on the hosts the run before it played on, by their names in the state ("Follow-ups run on the hosts this template played on, as named in the workspace's state."), and only on those still in the state when it starts. If none is left, it fails with "none of the hosts the previous run played on are in the workspace's state any more". A follow-up never widens to the whole state.

**Never allowed**, whatever the switch says: a chain between a template that reads a workspace and one that uses the Pulsix inventory (in either direction), and a chain between templates of two different workspaces. A save or a start with such a follow-up is refused: "… and … cannot be chained: one takes its hosts from a Terraform workspace and the other from Pulsix's inventory" or "… and … cannot be chained: they take their hosts from different Terraform workspaces". The follow-up picker offers only what may be chained; see [Follow-up runs](/pulsix/user/playbooks-and-jobs/#follow-up-runs). Changing a template's inventory source is refused while the template has a follow-up, or is the follow-up of another template, that the new source cannot chain with. Its own follow-ups can be removed in the same save; remove it from other templates' follow-ups first.

**Turning it off** asks "Turn off follow-ups?": "Queued follow-up runs of this workspace are cancelled; follow-ups set on templates stay and start again when this is turned on."

- The follow-ups set on templates stay as they are and do nothing while the switch is off. The picker shows each as "Inactive while the workspace does not allow follow-ups".
- A run of such a template still runs; each of its follow-ups is recorded skipped with "follow-ups are off for the workspace".
- Queued follow-up runs that read the workspace are cancelled with "not started: follow-ups were turned off for the workspace". No one gets a personal notice; channels that hear of failed runs hear of it as a cancelled run, as with any cancelled run. The activity entry of the change counts them. A follow-up run already running finishes.

**Follow-ups and waiting.** A follow-up run waits for an apply like any run and ends after 24 h like any run, but it never replaces another run and is never replaced: it covers only the hosts of the run before it. Under "Skip runs" a follow-up that would wait is not started and is recorded skipped. A follow-up whose template already has a queued run, a waiting one included, waits until that run has ended; a waiting run ends at the latest after 24 hours.

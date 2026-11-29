---
title: Shared resources
description: Define a repository, job template or check once for every organization.
sidebar:
  order: 5
---

If you run Pulsix for more than one customer, you usually maintain the same
playbook repository, the same job templates and the same checks in each of their
organizations — and repeat every later correction in each one. **Shared
resources** remove that duplication for the three things that are genuinely
yours to maintain centrally: repositories, job templates and checks. Credentials
and jump hosts are never part of this — see [Credentials and access](#credentials-and-access)
below for why.

## Where to find them

Each kind has its own page in the *Instance* group of the settings navigation:
*Settings → Instance → Shared repositories*, *Shared job templates* and *Shared
check definitions*. Each page lists the definitions of that kind. Click a row to
open it, or use its ⋯ menu to open or delete it.

Creating and editing happen on a page of their own, with the whole width for the
form. *Create definition* (or *Save definition* for an existing one) and *Cancel*
stay in view at the bottom. If you leave the page with changes you have not saved,
Pulsix asks before discarding them.

## Creating one

Use *Add repository definition*, *Add job template definition* or *Add check
definition* on the matching page. You define a repository, a job template or a
check the same way you would inside an organization. The moment you save it, it
appears in **every** organization on this installation,
automatically — nobody has to ask for it, and no organization has to go
looking for it. Any organization you create afterwards starts with it already
there too.

Inside an organization, a shared resource is marked so nobody mistakes it for
a local one and goes looking for an edit button that isn't there. It behaves
like any other resource everywhere else: it runs playbooks, measures hosts,
and is picked up by schedules and webhook triggers exactly like one an
organization built itself.

## What stays yours to manage, and what belongs to the organization

A shared resource is split down the middle, and the split is the same idea
for all three kinds: whatever is identical for every customer is yours to
manage centrally; whatever names a particular customer's own world is theirs.

| | You manage centrally | Each organization fills in |
|---|---|---|
| **Repository** | Name, URL, branch, subfolder | Its own credential |
| **Job template** | The playbook, the file path, the default limit, the extra variables and their form | The inventory scope and the SSH credential |
| **Check** | The key, what is measured, its parameters, how often it runs | Where it applies (organization, group or host) and whether it is switched on |

Inside an organization, the fields you manage show up disabled rather than
hidden — they still describe the resource, this is simply not the place to
change them. The fields each organization fills in stay fully editable,
because the resource does not work at all without them: a repository needs a
credential before anything can be cloned from it, a job template needs a
scope and a credential before it can run, and a check needs somewhere to
apply before it means anything.

An organization can turn a shared check off for its own fleet, or narrow a
shared job template's scope down to one group — doing so never affects any
other organization, and never changes the definition you manage.

## Credentials and access

**A shared resource never stores a credential of its own, by design — not by
a rule someone has to remember to follow.** A repository definition carries
only its name, URL, branch and subfolder; nothing about *how* to reach it. For the
same reason the URL must not contain a username, password or token: a definition that
does is refused on save, because every organization it reaches would read it. (A user
name in an `ssh://` or `git@host:path` URL is fine.) A definition stored with one
before this rule keeps working but shows its URL with the secret hidden; saving it
with the hidden URL keeps the stored one, so replace the URL with a plain one and
rotate the token.
Each organization supplies its own credential, the same way it would for a
repository it created itself, and that credential is never visible from any
other organization — not in a repository's details, not on a run, not
anywhere. Reusing the SAME credential across every one of your customers
would hand each of them a key able to reach every other customer's systems,
which defeats the entire point of separating them into organizations in the
first place. Because a shared definition simply has no field to put a
credential in, that mistake cannot happen by omission.

The same reasoning is why jump hosts are never shared: they name a
customer's own network path and have no meaning outside it.

A shared job template's extra variables follow the same rule. You give them a
form with the same [variable editor](/pulsix/user/inventory-and-variables/#variable-schema)
used inside an organization, but that form cannot
declare a **secret** field: a shared definition's values are written into every
organization as ordinary variables, so there is nowhere for a secret to be kept
secret. The editor does not offer the type, and a definition that tries to use
one is refused. A value that must stay hidden belongs in the organization that
owns it, as a credential.

The values a definition holds must also match its schema: a key the schema does not
declare, or a value that does not fit its field, is refused when you save the
definition. A required field may stay without a value there, since a run's overrides
can give it one. When you upgrade, a value an existing definition holds under an
undeclared key is no longer sent to runs; declare the field in the schema, or remove
the value, and save the definition again to propagate it.

## Playbook and variables of a shared job template

The fields of a shared job template are always typed in by hand. Linking a
template's variables to its playbook, so the form follows what the playbook
declares, works only for an organization's own job templates; a shared
definition never reads its playbook's variables, and inside an organization its
variables page is read-only. The **Active** switch works as everywhere else: an
inactive field is left out of the form and its value is not sent to runs, in
every organization.

A shared job template names its playbook by the file's **path inside the
repository**, written the one way a repository sync lists it: relative, ending
in `.yml` or `.yaml`, made of letters, digits, dots, underscores, slashes and
hyphens, at most 200 characters before the extension, with no leading `/`, no
`./`, no empty, `.` or `..` segments — so
`playbooks/deploy.yml`, not `./playbooks/deploy.yml` or `playbooks//deploy.yml`.
A path in any other spelling is refused when you save the definition.

## Editing and renaming

Changing one of the fields you manage — a repository's branch, a job
template's extra variables, a check's interval — updates it in every
organization immediately. Credentials, scopes and bindings each organization
has set up are never touched by this.

Renaming a shared resource to a name one of your organizations is already
using for something of its own is refused, and the message names which
organization. That message is shown only to you, as the instance
administrator — an organization never learns that another one exists, let
alone its name.

## Deleting

Deleting a shared resource is refused while any organization still depends on
it — through a schedule, a webhook trigger or a run configuration that names
it — and the message says which organization and what it is using. This
keeps your own cleanup from silently breaking a customer's automation; remove
or reassign what depends on it first, in that organization, then delete the
shared resource.

An organization cannot delete its own copy of a shared resource — only you
can, by deleting the definition itself. An organization that does not want to
use a shared check can switch it off; wanting a shared resource not to exist
in one particular organization at all is a request to bring to you.

## Making an organization's repository shared

A repository created inside one organization that you meant for all of them does
not need to be created again. In that organization's *Repositories* list, the row
menu has **Make shared…** for instance administrators.

- The repository becomes available in every organization, as if you had created it
  under *Shared repositories*. Its address, branch and subdirectory become visible to
  every organization; its credential does not.
- The organization it came from keeps everything attached to it — job templates,
  schedules, webhook triggers, run history and its own credential. Inside that
  organization, the name, address, branch and subdirectory become read-only and are
  changed under *Shared repositories* from then on.
- Every other organization gets it without a credential and adds its own.

It is refused while another organization already has a repository with the same
name (rename one of them first), while the address contains a password or token,
and when the repository is already shared. An organization with its own repository
at the same address keeps it untouched; the dialog lists such organizations for
your information.

## Making a shared repository organization-only

The reverse is **Make organization-only…** in the row menu under *Shared
repositories*. Choose the organization that keeps it — preselected when the
repository was made shared from one. That organization keeps its copy as an
ordinary repository of its own, with everything attached to it.

It is refused while any other organization still uses the repository — a playbook,
job template, schedule, webhook trigger or run on its copy — or while a shared job
template uses it; the message names what is in the way. Every other organization
loses its copy, including a credential it had set on it (the credential itself
stays), and finds an entry about it in its own activity log. Both actions are
recorded in the activity log of the organization that keeps or gave the repository.

## What your organizations see

From inside an organization, a shared repository behaves exactly like the
ones described in [Playbooks and jobs](/pulsix/user/playbooks-and-jobs/#shared-with-you-by-the-installation),
and a shared check like the ones described in
[Monitoring](/pulsix/user/monitoring/#checks-shared-by-the-installation).

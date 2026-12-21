---
title: Credentials and jump hosts
description: Store SSH keys, passwords and Git credentials, and connect hosts through jump hosts.
sidebar:
  order: 2.5
---

*Credentials*, in the sidebar under Infrastructure, is where Pulsix keeps the
secrets it uses to reach your hosts and your Git repositories. Every value is encrypted; once stored, a secret is
never shown again.

## Credential kinds

| Kind | Used for |
|---|---|
| SSH key | Logging in to managed hosts |
| SSH password | Hosts without key login (Windows over SSH, appliances) |
| Git deploy key | Pulling a private playbook repository |
| Git token | Pulling a private playbook repository over HTTPS |
| Ansible Vault password | Reading a repository's encrypted files |

Each credential has a name and, for SSH kinds, a username — the account it logs in
as, unless a host or jump host names a different one.

## Encrypted files in a repository

If your playbook repository keeps some of its values encrypted — passwords, API
keys, anything you would not commit in the clear — Pulsix needs the passphrase that
opens them, or the run fails on the first encrypted file it reads.

Store each passphrase as an **Ansible Vault password** credential, then open
*Repositories*, edit the repository, and add it under **Vault
identities**. This field sits beside the credential the checkout itself uses, and
the two are deliberately separate: one gets Pulsix *to* the repository, the other
gets it *into* the repository's encrypted files. A deploy key cannot serve as
either, and only Vault password credentials are offered here.

### Vault identities and labels

A repository can hold more than one vault passphrase, each under its own **label**.
This is Ansible's own concept — the same `--vault-id` label you used when you
encrypted the file (`ansible-vault encrypt --vault-id production@prompt
vars/prod.yml`) — so Pulsix can open a repository whose production and staging
variables (say) are encrypted with two different passphrases. A label should match
what the file was encrypted with, but a typo there usually does *not* fail the run:
Ansible falls back to trying every password it was given until one opens the file,
so a mislabelled passphrase still decrypts it, just slower and without telling
anyone the label was wrong. That silence is exactly why it goes unnoticed, and why
the run page lists the labels a run actually received — see the **Vault
identities** card at [Playbooks and jobs](/pulsix/user/playbooks-and-jobs/#running-and-following-a-job),
the place to check whether a label landed where you meant it to.

Add a row per passphrase: the label, and the **Vault password** credential that
opens it. A repository with only one passphrase needs only one row. The run and
job template pages at [Playbooks and jobs](/pulsix/user/playbooks-and-jobs/) cover
how a job template can add further labelled passwords on top of a repository's own
set, and how a run shows which it was given.

Nothing you store here is written anywhere a run can leave behind: every passphrase
is handed to the run while it works and removed with the run's own working
directory, and all of them are stripped out of everything the run reports.

## Adding an SSH key

*Add credential* offers two ways to get a key:

- **Generate a new key**: Pulsix creates an ed25519 key pair. The private key is
  sealed immediately and never leaves the server.
- **Import a private key**: paste an existing ed25519, ECDSA or RSA key (2048 bits or
  longer; DSA keys are not accepted). If the key has a passphrase, enter it once —
  it is used to decrypt the key on import and is never stored.

Either way, the dialog then shows the **public key** once, with a comment
`pulsix:<org>:<credential name>` (renaming the credential later updates the comment
on every read), and three ready-made snippets to install it on the target: an
`authorized_keys` line, a cloud-init snippet, and a Terraform snippet, each on its own
tab with a copy button. Copy whichever fits how you provision the host. A host's SSH
access dialog shows the same under *Install this key on the host*. The private key itself is never shown, downloaded or
returned by the API.

## Expiry

An SSH password, Git token, or a key you gave an expiry date shows a warning 30 days
before it expires, and an "expired" badge once it has. Renew it from the credential's
own dialog; nothing else about it changes.

## Rotating an SSH key

**Rotate key** on an SSH key credential replaces the key without a visit to every
host. Pulsix generates a new key pair and runs the rotation in three steps:

1. One job per host and jump host that references the credential logs in with the
   *old* key — still valid — and installs the new public key.
2. For each host, a connection test logs in with the *new* key. It starts only after
   that host's installation succeeded; if the installation failed, the test is
   cancelled.
3. When every installation and every test succeeded, the new private key is sealed
   onto the credential (its fingerprint on the credential page changes), and one job
   per host and jump host logs in with the new key and removes the old public key.

If anything in steps 1 or 2 failed, nothing is replaced and no old key is removed —
every host keeps working with the old key until you fix the failing host and rotate
again. A failed removal in step 3 leaves the old key installed on that host; the
credential already uses the new key. The pending new key travels only inside the
sealed jobs; it never rests in the clear anywhere else.

A credential can have only one rotation at a time: *Rotate key* is refused while a
rotation of it is still running, removals included.

The old key is removed from exactly the hosts and jump hosts the rotation covered
when it started — Pulsix takes that list at the start and keeps it. A host you
detach from the credential while a rotation is running is still cleaned up: the old
key sits in its authorized_keys and must go, even though it no longer logs in with
the credential. (A host you delete outright while the rotation is running is skipped —
there is nothing left to clean.) Rotations started before this behaviour keep the
previous rule: they remove the old key from the hosts that use the credential when
the rotation finishes.

A credential that nothing references yet re-keys immediately — no jobs.

Rotation keeps the usage links intact: hosts and jump hosts keep pointing at the
credential, and deleting it still requires clearing those references first.

## Credentials for Terraform workspaces

Two kinds serve Terraform workspaces.

**S3 state backend** holds where a workspace keeps its state: Endpoint (empty for AWS), Region, Bucket, Key prefix, Path-style addressing, Server-side encryption and Skip S3 compatibility checks, plus the Access key ID and Secret access key, which are write-only ("Leave both empty to keep the stored keys."). "Test" checks the stored settings; it needs a saved credential, and while the form holds unsaved changes it waits with "Save the changes first: the test uses the stored settings and keys." Saving changes only the settings you touched, so a rename keeps a change another admin saved meanwhile. One credential serves one workspace, and two credentials may not overlap: a location inside a prefix of another credential's, or one that contains it, is refused. The list shows how many workspaces use each credential. See [State and secrets](/pulsix/user/terraform/state-and-secrets/).

**Environment variables** holds provider credentials as name and value pairs. Values are write-only: "Values are never shown again. Saving new variables replaces the whole set; leave the rows closed to keep the stored ones." Names that steer the run (`PATH`, `TF_LOG*`, proxy and endpoint names and the others listed under State and secrets) are refused with "This name is one the run itself uses and cannot be set here." Use `TF_VAR_<name>` for a secret input variable.

A credential that a workspace uses cannot be deleted, and a change of an S3 state backend's location that a workspace's state key no longer fits is refused.

## Usage and deletion

Each credential's row shows what uses it — how many hosts and how many jump hosts.
A credential currently referenced by a host or a jump host cannot be deleted; point
those references at a different credential first, then delete it.

## Jump hosts

A jump host (SSH bastion) is an org-level object: an address, port, username and the
credential it logs in with. A jump host can itself be reached through another jump
host, chained up to four hops deep.

Which jump host a managed host actually uses is resolved in this order:

1. **The host itself** — set explicitly, or forced to a direct connection. You can set
   it in the host's add and edit dialog (*Hosts → Add host*, or *Edit* on the host)
   or in the host's SSH access dialog.
2. **Its inventory group** — the nearest ancestor group (walking up from the groups
   the host directly belongs to) that has a jump host set, in the group's *Edit group*
   dialog.
3. **The zone default** — set once per zone under *Jump hosts*.
4. Otherwise the host connects directly.

In the host dialog, the **Jump host** field offers three choices: **Inherited** (the
default, which follows steps 2 to 4 and shows what it currently resolves to),
**Direct, no jump host**, and a specific jump host from this list. Typing a name that
is not in the list offers *Create "name"*, which adds a new one on the spot. Changing the field needs
permission to change the inventory, and creating a jump host needs permission to
manage credentials.

The resolved route — and the chain of jump hosts it passes through — is shown on the
host's own SSH access dialog and as the route in the host page's header. See [Hosts](/pulsix/user/hosts/#ssh-access-and-jump-hosts).

### Jump host key pins

A connection test that runs through a jump host reports what that jump host's SSH
server presented: its fingerprint shows up in the test result and on the *Jump
hosts* page. Like a host key, the jump host's key is trusted on first
use until you pin it — **Pin host key** (in the jump host's row menu) stores exactly the fingerprint a test observed.

A pinned jump host is verified on every connection through it:

- A run, ad-hoc command, bootstrap or key rotation that dials the jump host demands the
  pinned key before connecting.
- A **changed** key (the server presents a different one than the pin) fails every
  connection through the jump host. Run a connection test for a host routed through it
  to see the change, pin the newly observed key, and run another connection test —
  once a test confirms the new key, the block lifts. Re-pinning alone does not unblock
  the jump host, the same rule a changed host key follows.
- A pin that holds only a fingerprint (no full key yet — one made before full jump
  host keys were kept) is marked **pin needs confirmation**; the next confirming
  connection test completes it automatically, the same way the daily re-test completes
  host pins.

**Unpin host key** removes the pin; the jump host's key goes back to trust on first use until
the next connection test is pinned. The newest observation stays visible on the jump
host's row even without a pin.

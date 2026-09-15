---
title: Credentials and jump hosts
description: Store SSH keys, passwords and Git credentials, and connect hosts through jump hosts.
sidebar:
  order: 2.5
---

*Settings → Credentials* is where Pulsix keeps the secrets it uses to reach your
hosts and your Git repositories. Every value is encrypted; once stored, a secret is
never shown again.

## Credential kinds

| Kind | Used for |
|---|---|
| SSH key | Logging in to managed hosts |
| SSH password | Hosts without key login (Windows over SSH, appliances) |
| Git deploy key | Pulling a private playbook repository |
| Git token | Pulling a private playbook repository over HTTPS |

Each credential has a name and, for SSH kinds, a username — the account it logs in
as, unless a host or jump host names a different one.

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
`authorized_keys` line, a cloud-init snippet, and a Terraform snippet. Copy whichever
fits how you provision the host. The private key itself is never shown, downloaded or
returned by the API.

## Expiry

An SSH password, Git token, or a key you gave an expiry date shows a warning 30 days
before it expires, and an "expired" badge once it has. Renew it from the credential's
own dialog; nothing else about it changes.

## Rotating an SSH key

**Rotate key** on an SSH key credential replaces the key without a visit to every
host: Pulsix generates a new key pair and schedules one job per host and jump host
that references the credential. Each job logs in with the *old* key — still valid —
and installs the new public key. When every job of the rotation has finished, the new
private key is sealed onto the credential and its fingerprint on the credential page
changes; if any job failed, nothing is replaced — the credential keeps the old key
until you fix the failing host and rotate again. The pending new key travels only
inside the sealed job payloads; it never rests in the clear anywhere else.

A credential that nothing references yet re-keys immediately — no jobs.

Rotation keeps the usage links intact: hosts and jump hosts keep pointing at the
credential, and deleting it still requires clearing those references first.

## Usage and deletion

Each credential's row shows what uses it — how many hosts and how many jump hosts.
A credential currently referenced by a host or a jump host cannot be deleted; point
those references at a different credential first, then delete it.

## Jump hosts

A jump host (SSH bastion) is an org-level object: an address, port, username and the
credential it logs in with. A jump host can itself be reached through another jump
host, chained up to four hops deep.

Which jump host a managed host actually uses is resolved in this order:

1. **The host itself** — set explicitly on the host's SSH access card, or forced to a
   direct connection.
2. **Its inventory group** — the nearest ancestor group (walking up from the groups
   the host directly belongs to) that has a jump host set, on that group's *Settings*
   tab.
3. **The zone default** — set once per zone under *Settings → Jump hosts*.
4. Otherwise the host connects directly.

The resolved route — and the chain of jump hosts it passes through — is shown on the
host's own SSH access card. See [Hosts](/pulsix/user/hosts/#ssh-access-and-jump-hosts).

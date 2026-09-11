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

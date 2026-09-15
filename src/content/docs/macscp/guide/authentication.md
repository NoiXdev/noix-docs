---
title: Authentication
description: Passwords, SSH keys, the SSH agent, the key manager, and host-key pinning.
sidebar:
  order: 3
---

macSCP authenticates over SSH with a password, a key from a file, or your SSH agent. S3 and WebDAV sessions authenticate with credentials (access key/secret key, or user name and password with Basic, Digest, or TLS authentication).

## Passwords

A saved session stores its password in the macOS Keychain — never in a file. The CLI looks it up in a defined order; see [Command line](/macscp/reference/command-line/#secrets).

## SSH keys

macSCP authenticates with:

- **ed25519, RSA, and ECDSA** keys, with or without a passphrase.
- Keys **from a file** or from **your SSH agent**.
- **PEM-format private keys** (PKCS#1, SEC1, PKCS#8, plain or passphrase-protected) open directly.
- The **key manager** converts a PEM file to OpenSSH format on import.

## SSH agent

Choose agent authentication and macSCP uses the identities already loaded in your local agent — the private key never leaves it.

:::caution
Several identities in your agent are offered as separate login attempts, at most six per connection. On a server running fail2ban with its default `maxretry = 5`, a single connect attempt can therefore trip the jail and get your address banned. Unload the identities you do not need, or use one key from a file.
:::

## `~/.ssh/config`

Entries from `~/.ssh/config` appear automatically in the connection form, so you can start from a host block you already maintain.

## Host keys

Host keys are pinned per connection:

- The **first connect** shows the fingerprint and asks you to confirm it.
- An **unknown** key is refused unless you explicitly consent.
- A **changed** key is a **hard stop** — the user decider is never consulted, and no setting or CLI flag can wave it through. Verify the change out of band, then update the entry in **Sessions → Known Hosts** (⌘⇧K).

:::note
macSCP signs and verifies RSA keys with the SHA-512 variant. A server that accepts only the SHA-256 signature still refuses RSA keys, whether the key comes from a file or an agent — see [Troubleshooting](/macscp/reference/troubleshooting/).
:::

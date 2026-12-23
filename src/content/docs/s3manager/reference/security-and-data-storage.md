---
title: Security and Data Storage
description: How S3 Manager stores credentials and data locally, account export encryption, and how to report a security vulnerability.
sidebar:
  order: 1
---

S3 Manager stores all data on your device. No credentials, account metadata, or settings are sent to any first-party server.

## Where your data lives

| What | Mechanism | Location |
|---|---|---|
| Secret access keys | Encrypted with the OS credential store; the encrypted value is stored in the local database | `s3manager.db` in the app data directory (see below) |
| Account metadata | Local database (`accounts` table) | `s3manager.db` |
| App settings | Local database (`app_settings` table) | `s3manager.db` |

### Secret access keys

Secret access keys are encrypted with the operating-system credential facility before being written to disk:

| Platform | Backing store |
|---|---|
| macOS | Keychain Services |
| Windows | DPAPI (Data Protection API) |
| Linux | libsecret / KWallet (saving is refused if unavailable — no plaintext fallback) |

The ciphertext is stored in the `account_secrets` table of the local database. The plaintext key is never written to disk unencrypted. If encryption is unavailable on a given system (Settings shows **Secrets encryption** as *Unavailable*), S3 Manager refuses to save the secret and raises an error.

### Database location

The database file is named `s3manager.db` and lives in the app's data directory:

| Platform | Path |
|---|---|
| macOS | `~/Library/Application Support/s3manager/s3manager.db` |
| Windows | `%APPDATA%\s3manager\s3manager.db` |
| Linux | `~/.config/s3manager/s3manager.db` |

The database contains three tables: `accounts` (label, provider, region, endpoint, access key ID), `account_secrets` (encrypted secret key ciphertext), and `app_settings` (key/value pairs for preferences).

### No telemetry

S3 Manager makes no network requests to any NoiX or third-party analytics endpoint. The only outbound connections it initiates are to your configured S3 endpoints and, if you opt in, to GitHub Releases to check for updates.

## Account export security

When you export accounts ([Accounts and Providers](/s3manager/guide/accounts-and-providers/)), the export file is always a base64-encoded envelope. Security depends on whether you set a password:

| Mode | Encryption | Key derivation |
|---|---|---|
| No password | None — JSON payload encoded as base64 | — |
| Password set | AES-256-GCM | scrypt (N=32768, r=8, p=1) with a random 16-byte salt |

:::caution
An export file created without a password contains your secret access keys in plain text (base64-encoded). Treat it like a credentials file and delete it once imported.
:::

When a password is set, the payload is encrypted with AES-256-GCM. The scrypt parameters are stored in the envelope alongside the random salt, IV, and GCM authentication tag. Decryption will fail if the password is wrong or the file is corrupted (authentication tag mismatch).

## Vulnerability reporting

Only the latest released version of S3 Manager receives security fixes.

**Do not report security vulnerabilities through public GitHub issues.**

To report a vulnerability privately:

1. Go to the [Security tab](https://github.com/NoiXdev/s3Manager/security/advisories) of the repository.
2. Click **Report a vulnerability** and fill in the details.

If you cannot use private reporting, email the maintainer at **ich@dginx.de**.

Include where possible: a description of the vulnerability and its impact, steps to reproduce or a proof of concept, and the affected version and operating system.

Acknowledgement target: within **5 business days**. Once a fix is released, reporters are credited in the release notes unless they prefer anonymity.

Reports are especially welcome for: credential handling, the boundary between the app window and its background process, presigned-URL generation, and the auto-update/release pipeline.

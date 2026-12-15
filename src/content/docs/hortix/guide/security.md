---
title: Security
description: Learn how archives are encrypted, which keys exist and how to back them up, what the hub stores, how agents authenticate and which ports to expose.
sidebar:
  order: 11
---

This page says what Hortix protects, with which keys, and what you have to look after yourself. Hortix is a release candidate. It has not had an independent security review.

## Encryption of archives

Every archive is encrypted with [age](https://age-encryption.org) to a list of **recipients**, which are public keys. It happens on the host that ran the backup, while the archive is written. Nothing is stored or uploaded unencrypted, and Hortix refuses to run with no recipient.

The recipients are:

- the **hub's own key**, which the hub generates when it first starts, and
- any further keys you add in `encryption.recipients` in the [config file](/hortix/guide/config-as-code/), such as an age key of your own, and
- the keys of the host that made the archive, if it has any (see [keys per host and per customer](#keys-per-host-and-per-customer)).

Anyone who holds the private half of any recipient can decrypt the archives made for it. Anyone who holds none cannot, including the people who run your storage. The **Encryption key** page lists the recipients.

An archive is verified when it is read: age authenticates the data, and the manifest records a SHA-256 for every entry.

### Keys per host and per customer

If several customers' hosts connect to one hub, each customer can hold a key of their own that opens their archives and nobody else's. Add the customer's public key to their host, on the host's page under **Encryption keys** or with `encryption.agents` in the [config file](/hortix/reference/configuration/#encryptionagents). Every new archive of that host is then encrypted to the hub's keys and to the customer's key. The customer keeps the identity (the private half) and never gives it to you.

What a customer key opens, and what it does not:

- It opens the archives of **that host** made after the key was added, and nothing else. It cannot open another host's archives.
- It does not open archives made **before** it was added. Archives are never re-encrypted. Each archive records the keys it was encrypted to, so you can check (run detail, or `hortix archive inspect`).
- It does not take the hub out of the picture. The hub's key stays on every archive, so you can still restore through the hub, and so anyone who holds the hub private key can open every host's archives. There is no mode in which the hub cannot read an archive.
- A key you remove from a host stops being used for new archives. A copy of the identity still opens the archives it was added to.

A customer restores with their own identity and the steps in [Manual restore](/hortix/guide/manual-restore/#restore-with-a-key-of-a-host).

:::caution
Config keys are tied to a host by its **name**. A host that enrolls under a name before the real host does gets the keys of that name, until the name is ambiguous. Then neither host gets them, and the host page shows the problem. To avoid it, enroll the customer's host first, then add its entry to the config file, and check the host's page. When you revoke a host, remove its `encryption.agents` entry as well: names default to the host name and can collide, so the next host that enrolls under that name, or is renamed to it, would get the customer's key on its archives. The hub logs when a host starts getting an entry's keys. Per-host keys must be X25519 keys (`age1...`). On the host's page you can add up to 32 keys, one per line.
:::

## The keys and their backup

Two secrets matter. Keep both outside the system they protect.

### `HORTIX_SECRET_KEY`, the hub's master key

It is 64 hexadecimal characters. You create it before the first start (`openssl rand -hex 32`). The hub uses it to seal what it stores at rest:

- the hub's own private age key,
- the private key of the hub's certificate authority,
- the logins and keys of S3 and SFTP targets, including per-host ones,
- the passwords of database credentials,
- the secrets of notification channels,
- the two-factor secrets of users.

Lose it and the hub can open none of these. You would set up the hub again, enter targets and credentials again and enroll every host again. The archives in your storage stay intact, but you could then only open them with a copy of the hub private key or a key of your own. **Back up the key and keep it apart from the hub's data volume.** There is no rotation command in this release: you cannot change the key of an existing hub.

### The hub private key

It is the key that opens your archives. The web interface shows it **once**, to an admin, under **Encryption key** → **Show hub private key**. Do this right after the install, and store it offline, in a password manager or on paper.

- If you lose the hub, this copy is how you read your archives. Hortix cannot show it again, and nobody can recover it without `HORTIX_SECRET_KEY` and the hub's data volume.
- By default the hub keeps its private key, sealed, so that it can restore for you. With `encryption.keep_private_key: false`, the hub forgets the key right after you have shown it. Then every restore from the web interface asks for the key file, and the hub cannot open an archive without you. A key that was never shown is not forgotten, so you cannot lock yourself out by setting the option early.
- When the hub restores, it gives the agent a key for that one archive only, not the private key.

A key **of your own** is the better long-term answer. Create one on a machine you trust, add its recipient to `encryption.recipients`, and keep the identity offline. Every new archive then opens with your key, with or without the hub. The old archives stay readable only with the key they were made for.

```sh
docker run --rm --user "$(id -u):$(id -g)" -v "$PWD":/keys noixdev/hortix:1.0.0-rc.2 keygen --out /keys/offsite.txt
```

A standalone agent has no hub key. It needs at least one recipient of your own.

## What the hub stores

Everything is in the hub's data volume, `/var/lib/hortix`:

| Data | Protection |
|---|---|
| Users | A salted hash of the password. |
| Sessions | The session id is stored as a hash. |
| Target logins, credential passwords, channel secrets, two-factor secrets | Sealed under `HORTIX_SECRET_KEY`. Write-only: the web interface and the API never show them again. |
| Hub age key, certificate authority key | Sealed under `HORTIX_SECRET_KEY`. |
| Jobs, runs, restores, targets, policies, audit log | In the clear. A run's record holds the manifest of its archive: names, sizes and checksums of the entries, never the data. |

The hub does not receive the contents of your backups. Archives go from the agent straight to the targets.

Hortix does not back up its own data volume, so back it up yourself, together with `HORTIX_SECRET_KEY` and a saved copy of the hub private key.

The [config file](/hortix/guide/config-as-code/) can recreate targets, policies, channels, users and credentials. It cannot hold the hub's age key or its certificate authority: both are generated on the first start and live only in the data volume. A hub rebuilt without the volume therefore has a new key and a new authority, and `HORTIX_SECRET_KEY` alone does not bring them back. In that case:

- archives made before open only with the saved hub private key or a recipient key of your own, and the new hub marks them **Unverified**;
- every host must enroll again;
- history (runs, audit log) is gone.

## Agents

An agent proves who it is with a **client certificate** from the hub's own certificate authority.

- **Enrollment:** a one-time token that carries a secret and the fingerprint of the hub's certificate authority. The agent checks the hub against that fingerprint, then creates its own private key and sends only a signing request. The key never leaves the host. A token can be revoked and expires. Revoking a host revokes its token too.
- **Certificates** are valid for 90 days and are renewed while the agent is connected. The hub's authority is valid for ten years.
- **The agent port** (8443) accepts only mutual TLS under that authority. Connections that present no certificate are bounded and dropped.
- An agent gets from the hub the **targets** of its policies with their logins, in plain text, over that connection. It keeps its last policy in its data volume, sealed under a key derived from its own identity. **A compromised host reveals the logins its agent holds.** Give each host its own login per target, limited to its own folder (see [per-host logins](/hortix/guide/storage-targets/#per-host-logins)), so that one host cannot read or erase the archives of the others.
- **Database credentials** that you store in the hub reach an agent only for the jobs an admin has released them to. A label alone does not fetch a password.

:::note[Current behaviour, may change in a later release]
A revoked agent keeps running its cached policy and keeps trying to connect. The hub rejects it, but nothing stops the agent. Stop the agent's container when you revoke a host. See [Hosts and agents](/hortix/guide/hosts-and-agents/#revoking-a-host).
:::

## Docker socket

Hub (in all-in-one mode) and agent containers mount `/var/run/docker.sock`. Whoever controls that socket controls the host: it is effectively root. Hortix needs it to find containers, run dumps and hooks in them, copy their files and, for restores, to start a helper container. Therefore:

- restrict who can sign in as an admin, and use viewers for everyone else;
- keep the hub's images up to date;
- do not mount the socket into containers you do not trust;
- remember that `hortix.pre` and `hortix.post` hooks run arbitrary commands, with the privileges of the container, and that anyone who can set labels on a container can set them.

A hub that runs with `command: hub` and not as all-in-one does not need the socket.

## Network exposure

| Port | What | Advice |
|---|---|---|
| `8080` | Web interface, API, and `/metrics` and `/health` with a token | Plain HTTP. Put a reverse proxy with TLS in front. Set `hub.public_url` to the `https` address so the session cookie is `Secure`. |
| `8443` | Agents (mutual TLS) | Needed only with agents on other hosts. Publish it directly. Do not terminate TLS in front of it. Allow it only from your agents' addresses. |

The hub connects outwards to your SMTP servers and webhook URLs, and the agents connect outwards to the hub and to the targets. Nothing else needs to be reachable from the internet.

Sign-in is protected by hashed passwords, a minimum length of 10 characters, optional two-factor codes with a lock after repeated errors, and sessions that end after 12 hours without use. There is no lock on wrong passwords. Put the web interface behind your proxy's rate limit or a VPN if it is reachable from the internet.

## Restores

A restore reads archives that came from a target, where someone with write access could have put a file. Hortix therefore:

- marks an archive **Unverified** when its host never reported it, and asks you to confirm it;
- extracts only into the intended directories and refuses members that escape them, sparse files and archives that expand beyond bounds;
- takes a [safety backup](/hortix/guide/restore/#the-safety-backup) before it writes.

## Reporting a problem

Report security issues privately, as the Hortix repository's security policy describes, not in a public issue.

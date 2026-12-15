---
title: Storage targets
description: Store archives in an S3-compatible bucket or on an SFTP server with a pinned host key, and see how they are laid out and how each host logs in.
sidebar:
  order: 2
---

A **target** is a place archives are uploaded to. Hortix supports two kinds: S3-compatible object storage and SFTP. You create targets on the **Targets** page or in the [config file](/hortix/guide/config-as-code/). A [policy](/hortix/guide/policies-and-retention/) says which targets a job uses.

Archives are encrypted before they leave the host, so a target never sees plain data. The agent that ran the backup uploads directly. The data does not go through the hub.

## S3 and compatible services

Works with Amazon S3, MinIO, Backblaze B2 and other services that speak the S3 API.

| Field | Meaning |
|---|---|
| **Endpoint** | The service's host and port, without `https://`, for example `minio.example.lan:9000`. Leave it empty for Amazon S3 (the region is then resolved from the bucket). Entering `s3.<region>.amazonaws.com` also works. Every other provider needs its endpoint. |
| **Region** | The bucket's region, for example `eu-central-1`. |
| **Bucket** | The bucket's name. It must exist. |
| **Prefix** | An optional folder inside the bucket. Archives go below it. |
| **Access key**, **Secret key** | The login. Both are stored sealed on the hub and never shown again. |
| **Use path-style addressing** | Needed by most self-hosted services such as MinIO: the bucket goes into the path and not into the host name. |
| **Allow plain HTTP (insecure)** | Talk HTTP instead of HTTPS. Only for a trusted network. |

Give the access key the rights to list, read, write and delete objects below the prefix. Hortix does not create the bucket. Retention deletes archives, and a restore reads them.

If you leave **Region** empty, Hortix first asks the service for the bucket's location, so the access key also needs `s3:GetBucketLocation`. Set the region to skip that request.

In the config file the same fields are `endpoint`, `region`, `bucket`, `prefix`, `access_key`, `secret_key`, `path_style` and `insecure`.

## SFTP

| Field | Meaning |
|---|---|
| **Host**, **Port** | The server. The port defaults to 22. |
| **User** | The login name. |
| **Path** | The directory archives are stored below. Hortix creates missing folders, so the user needs permission to create and write files there. |
| **Private key** | An unencrypted OpenSSH or PEM private key. Put its public key into the user's `authorized_keys`. Stored sealed on the hub. |
| **Host key fingerprint** | The server's host key, `SHA256:` followed by 43 characters. |

The host key is required. Hortix checks it on every connection and refuses to upload if the server presents another key, so a hijacked address cannot collect your archives. Get the fingerprint over a path you trust:

```sh
ssh-keyscan -p 22 nas.example.lan | ssh-keygen -lf -
```

Any one of the printed `SHA256:` lines works. Better, read the fingerprint on the server itself, with `ssh-keygen -lf /etc/ssh/ssh_host_ed25519_key.pub`.

Generate a key for Hortix with `ssh-keygen -t ed25519 -N '' -C hortix -f hortix_key`. Hortix cannot use a key with a passphrase.

## Where archives land

Every archive is stored under the host's id and the job name:

```text
<prefix>/<host id>/<job>/<job>-<UTC time>.tar.zst.age
<prefix>/<host id>/<job>/pre-restore/<job>-<UTC time>.tar.zst.age
```

For SFTP, `<path>` takes the place of `<prefix>`. The host id is the one the hub assigned when the host enrolled. It is shown on the host's page. The second form is the [safety backup](/hortix/guide/restore/#the-safety-backup) a restore takes before it writes.

Several hosts can share one bucket without mixing their archives. Retention only looks at archives of its own job below its own host id.

## Several targets

A policy can list several targets. The archive is uploaded to each, in the order of the policy. If one upload fails, the others still run.

- Every target got it: the run is `OK`.
- At least one target got it and at least one did not: the run is `Partial`.
- No target got it: the run is `Failed`.

The run page shows each target's result. The agent deletes its local copy after every run and never retries an upload later. A target that was down during a run does not get that archive. It gets the next one. Retention runs per target.

## Per-host logins

By default every host uses the target's shared login. On the **Targets** page, **Host keys** gives one host its own login for one target: an access key and secret key for S3, or a private key (and optionally a user) for SFTP. That host then uses it instead of the shared one.

Use this to limit the damage of a compromised host. Restrict each login in the storage service to that host's own folder, `<prefix>/<host id>/`. A host that must restore another host's archive also needs read access to that folder. Saving replaces the host's key if it had one, and removing it returns the host to the shared login.

Per-host logins are managed in the web interface only, not in the config file.

## Changing and deleting targets

Targets declared in the config file are read-only in the web interface. Change them in the file and reload.

You cannot delete a target while a policy uses it. Deleting a target removes it from the hub and leaves the archives where they are. Hortix never deletes anything beyond what retention selects.

The **Size of latest backups** shown on the overview and in the metrics is the total of the newest archive of each job on that target.

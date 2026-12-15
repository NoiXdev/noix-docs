---
title: Config as code
description: Declare targets, policies, notification channels, users and credentials in a YAML file, keep secrets out of it, and reload it without a restart.
sidebar:
  order: 7
---

Everything the web interface manages can also be declared in a file. Items from the file are **managed**: the web interface shows them read-only with a "Managed by config" note and the file's path, and the file is the only way to change them. Use this to keep the setup in Git, to rebuild a hub from scratch, or to stop people from editing production settings by hand.

You can mix both. Items you create in the web interface stay yours and are never touched by the file.

## Where the file lives

Mount the file at `/etc/hortix/hortix.yml`, or point `HORTIX_CONFIG` at another path. Without a file, Hortix runs on its defaults and the environment alone, which is all the [installation](/hortix/getting-started/installation/) needs.

```yaml
services:
  hortix:
    image: ${HORTIX_IMAGE:-noixdev/hortix:1.0.0-rc.1}
    command: all-in-one
    environment:
      HORTIX_SECRET_KEY: ${HORTIX_SECRET_KEY}
      S3_ACCESS_KEY: ${S3_ACCESS_KEY}
    volumes:
      - /var/run/docker.sock:/var/run/docker.sock
      - ./hortix.yml:/etc/hortix/hortix.yml:ro
      - hortix-data:/var/lib/hortix
    secrets:
      - s3_secret_key

secrets:
  s3_secret_key:
    file: ./secrets/s3_secret_key
```

## An example

```yaml
hub:
  secret_key: ${HORTIX_SECRET_KEY}
  # public_url: https://hortix.example.com
  # missed_grace: 30m

agent:
  timezone: Europe/Berlin          # cron schedules run in this zone

targets:
  - id: offsite
    name: Off-site S3
    type: s3
    s3:
      endpoint: s3.eu-central-1.amazonaws.com
      region: eu-central-1
      bucket: my-backups
      prefix: hortix
      access_key: ${S3_ACCESS_KEY}
      secret_key_file: /run/secrets/s3_secret_key
  - id: nas
    name: NAS
    type: sftp
    sftp:
      host: nas.example.lan
      user: hortix
      path: /volume1/backups/hortix
      private_key_file: /run/secrets/sftp_private_key
      host_key: SHA256:uNiVztksCsDhcc0u9e8BujQXVUpKZIDTMczCvj3tD2s

policies:
  - id: nightly
    name: Nightly
    default: true
    schedule: "0 3 * * *"
    targets: [offsite, nas]
    retention:
      keep_last: 3
      keep_daily: 7
      keep_weekly: 4
      keep_monthly: 6
    notifications: [chat]

notifications:
  - id: chat
    name: Team chat
    type: webhook
    webhook:
      url: ${CHAT_WEBHOOK_URL}
      signing_secret: ${CHAT_SIGNING_SECRET}

users:
  - username: admin
    role: admin
    password_file: /run/secrets/hortix_admin_password

credentials:
  - id: shop-db
    user: backup
    password: ${SHOP_DB_PASSWORD}
```

The Compose files in the Hortix repository come with a complete, commented example that covers e-mail channels and every key.

### What the file can hold

| Key | Holds |
|---|---|
| `targets` | Storage targets, S3 or SFTP. |
| `policies` | Schedules, targets in order, retention, notification channels and which one is the default. |
| `notifications` | Channels of type `email` or `webhook`, with their language and events. |
| `users` | Users with a role of `admin` or `viewer` and a password. |
| `credentials` | Database logins that `hortix.db.credential` labels refer to. |
| `encryption` | `recipients` (extra age keys archives are also encrypted to) and `keep_private_key`. |
| `hub` | The listeners, the public URL and address, the data directory, the secret key, `missed_grace` and the metrics token. |
| `agent` | The name, time zone, discovery interval and, for a remote agent, `hub_url` and the enrollment token. |

Every item has an `id`: lower-case letters, digits, `_` and `-`, starting with a letter or digit, at most 63 characters. Names must be unique within their kind. An empty `name` defaults to the id.

What the file does **not** cover: which policy a job uses, [per-host target logins](/hortix/guide/storage-targets/#per-host-logins), and the release of a credential to a job. Those stay in the web interface.

## Secrets stay out of the file

A secret in the file must come from the environment or from a file. A literal secret fails validation.

- `access_key: ${S3_ACCESS_KEY}` takes the value of the environment variable `S3_ACCESS_KEY`. A variable that is not set, or empty, is an error.
- `secret_key_file: /run/secrets/s3_secret_key` reads the secret from a file. This is the form for Docker secrets. A trailing newline is dropped. An empty file is an error.

These fields are secrets: `secret_key`, `access_key`, `password`, `enroll_token`, `private_key`, `signing_secret` and `metrics_token`. Each takes `${VAR}` or a `<field>_file` variant, not both. Use `$$` for a literal `$`.

Hortix never prints a secret in an error.

## Check the file

```sh
docker compose run --rm hortix config validate /etc/hortix/hortix.yml
```

This loads the file with the environment and the secret files exactly as the hub does, and prints `ok` or one line per problem. It exits with a non-zero code on any problem. Use it in CI and before every reload.

The validation covers schedules (cron syntax, no time zone prefix), references (a policy naming a target or channel that does not exist), SFTP host key format, user names and passwords (at least 10 characters), e-mail and webhook settings, and unknown keys.

## Environment variables

Any single value of the file can be set from the environment as `HORTIX_<PATH>`, with the path in upper case and dots turned into underscores. `hub.public_url` is `HORTIX_HUB_PUBLIC_URL`, `agent.timezone` is `HORTIX_AGENT_TIMEZONE`. The environment wins over the file. Lists (`targets`, `policies`, `users`, `credentials`) and `encryption.recipients` cannot be set this way.

A few short names are aliases: `HORTIX_SECRET_KEY` for `hub.secret_key`, `HORTIX_HUB_URL` for `agent.hub_url`, `HORTIX_ENROLL_TOKEN` for `agent.enroll_token`, `HORTIX_DATA_DIR` for the data directories and `HORTIX_HELPER_IMAGE` for `agent.helper_image`.

## Apply a change

Edit the file, validate it, then reload. A reload needs no restart:

- choose **Reload config** in the web interface (admin), or
- send the hub `SIGHUP`: `docker kill -s HUP <hub container>`.

If the file is invalid, nothing changes and the hub keeps its current settings. The web interface shows the problem lines. A valid file with remarks (for example a managed item whose name collided with one of yours) is applied and the remarks are shown.

A reload applies targets, policies, notification channels, credentials, users, extra recipients, `keep_private_key`, `missed_grace` and the metrics token. It pushes the changed policies to the agents. The listeners, the public URL and address and the data directory are read at start. Changing them needs a restart.

### What happens to items you remove

- A managed item that you remove from the file is deleted, unless something still uses it. For example, a target that a policy still uses is kept and flagged as removed from the config, and the reload warns you.
- A managed user that you remove is disabled and signed out. Users you created in the web interface are never touched.
- An item in the web interface with the same id as one in the file is adopted: it becomes managed.
- Renaming an item in the file keeps its id and everything that refers to it.
- The default policy of the file becomes the default, and the web interface cannot change it while the file claims one.

## Users from the file

A user in the file is created with the given role and password, and its password and role follow the file. The web interface cannot change them. A user with the role `viewer` can look at everything and change nothing. [Users and roles](/hortix/guide/users-and-roles/) has the details. This is also the way to have an admin from the first start, without the setup page.

## Standalone agents

An agent without a hub reads its targets, policy and credentials from the same file. A credential there lists the jobs that may use it:

```yaml
credentials:
  - id: shop-db
    user: backup
    password: ${SHOP_DB_PASSWORD}
    jobs: [shop]
```

Without `jobs` no job gets the credential. A hub ignores `jobs`. There an admin releases the credential to each host and job. See [Labels](/hortix/guide/labels/#database-logins).

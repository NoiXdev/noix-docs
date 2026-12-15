---
title: Configuration reference
description: Look up every key of the config file with its default and rules, the environment variables that override it and the variables that exist outside the file.
sidebar:
  order: 2
---

[Config as code](/hortix/guide/config-as-code/) explains how the file works, how to reload it and what happens to items you remove. This page lists every key.

The file is read from `/etc/hortix/hortix.yml`, or from the path in `HORTIX_CONFIG`. If `HORTIX_CONFIG` names a file that does not exist, that is an error. Without `HORTIX_CONFIG`, a missing default file is fine and Hortix runs on its defaults and the environment. An unknown key is an error.

Check a file with `hortix config validate <file>`.

## How values are resolved

1. The file is read.
2. `${VAR}` is replaced by the environment variable `VAR` in every string value. A variable that is not set or empty is an error. `$$` is a literal `$`. A `$` that is not followed by `{NAME}` or `$` is an error.
3. `<field>_file` keys are replaced by the content of that file, with one trailing newline removed. An empty file is an error.
4. Environment overrides (`HORTIX_<PATH>`) are applied.
5. Defaults are filled in and the result is validated.

### Secret fields

These fields are secrets: `secret_key`, `access_key`, `password`, `enroll_token`, `private_key`, `signing_secret` and `metrics_token`. In the file a secret must be written as `${VAR}` or given by its `<field>_file` key. A literal value is an error. Giving both `<field>` and `<field>_file` is an error too.

Environment overrides are not held to this rule: `HORTIX_HUB_SECRET_KEY=...` is fine.

## Keys

Durations are written like `30m` or `90s`.

### `hub`

| Key | Default | Meaning |
|---|---|---|
| `listen` | `:8080` | Address of the web interface and API. |
| `grpc_listen` | `:8443` | Address agents connect to. |
| `grpc_public_addr` | none | The address agents dial, such as `hub.example.com:8443`. `hortix hub` refuses to start without it. In all-in-one mode it is needed when agents on other hosts enroll. |
| `public_url` | none | The address of the web interface as people open it, for example `https://hortix.example.com`. With an `https` URL the session cookie is `Secure`. The links in notifications use it. Needs a restart to change. |
| `data_dir` | `/var/lib/hortix` | Where the hub keeps its database and keys. |
| `secret_key` | none | The master key: 64 hexadecimal characters (32 bytes). Required for the hub. Also `secret_key_file`. |
| `missed_grace` | `30m` | How long after its slot a scheduled run may start before it counts as missed. At least `5m`. |
| `metrics_token` | none | Bearer token for `/metrics` and `/health`. Both are off while it is empty. Also `metrics_token_file`. |

### `agent`

| Key | Default | Meaning |
|---|---|---|
| `name` | the host name | The name of the host in the web interface. In all-in-one mode the default is `local`. |
| `hub_url` | none | The hub's agent address: `host:port`, a bare host (port 8443) or an `https://` or `grpcs://` URL without a path. Empty means a standalone agent. |
| `enroll_token` | none | The enrollment token, read at the first start only. Also `enroll_token_file`. |
| `data_dir` | `/var/lib/hortix` | Where the agent keeps its identity, its policy cache, its queue of results and the scratch space where archives are built. In all-in-one mode the embedded agent uses `hub.data_dir` and ignores this key. |
| `timezone` | `UTC` | The time zone cron schedules run in. Must be a name the system knows, such as `Europe/Berlin`. |
| `helper_image` | the image of the running container | The image used for restore helper containers. When Hortix does not run in a container, `noixdev/hortix:<version>` without the version's leading `v`, for example `noixdev/hortix:1.0.0-rc.2`. |
| `discovery_interval` | `60s` | How often containers are scanned. At least `10s`. |

### `targets`

A list. Each item has these keys. The block that matches `type` is used, the other is ignored.

| Key | Meaning |
|---|---|
| `id` | Required. Lower-case letters, digits, `_` and `-`, starting with a letter or digit, at most 63 characters. Unique. |
| `name` | Shown in the web interface. Defaults to the id. Unique. |
| `type` | `s3` or `sftp`. |

`s3:`

| Key | Default | Meaning |
|---|---|---|
| `endpoint` | empty: Amazon S3 | Host and port without a scheme, for example `minio.example.lan:9000`. |
| `region` | none | The bucket's region. |
| `bucket` | none | Required. |
| `prefix` | none | A folder inside the bucket. |
| `access_key` | none | Required. Also `access_key_file`. |
| `secret_key` | none | Required. Also `secret_key_file`. |
| `path_style` | `false` | Put the bucket into the path instead of the host name. |
| `insecure` | `false` | Use HTTP instead of HTTPS. |

`sftp:`

| Key | Default | Meaning |
|---|---|---|
| `host` | none | Required. |
| `port` | `22` | 1 to 65535. |
| `user` | none | Required. |
| `path` | none | Required. The directory archives go below. |
| `private_key` | none | Required. An unencrypted OpenSSH or PEM key. Also `private_key_file`. |
| `host_key` | none | Required. `SHA256:` and 43 characters, as `ssh-keygen -lf` prints it. |

### `policies`

A list.

| Key | Default | Meaning |
|---|---|---|
| `id` | none | Required. Same rules as a target id. |
| `name` | the id | Unique. |
| `schedule` | required | A standard five-field cron expression. A `TZ=` or `CRON_TZ=` prefix is refused: use `agent.timezone`. |
| `default` | `false` | The policy for jobs that have none. Only one policy may be the default. |
| `targets` | none | Target ids, in order. Each must exist. |
| `retention.keep_last` | `0` | Keep the newest N archives. |
| `retention.keep_daily` | `0` | Keep one archive per day for N days. |
| `retention.keep_weekly` | `0` | Keep one archive per week for N weeks. |
| `retention.keep_monthly` | `0` | Keep one archive per month for N months. |
| `notifications` | none | Notification channel ids. Each must exist. |

The retention values must not be negative. How they combine is explained in [Policies and retention](/hortix/guide/policies-and-retention/).

### `notifications`

A list of channels.

| Key | Default | Meaning |
|---|---|---|
| `id` | none | Required. Same rules as a target id. |
| `name` | the id | Unique. |
| `type` | none | `email` or `webhook`. |
| `language` | `en` | `en` or `de`. |
| `events` | all | Limit the channel to some of `run_failed`, `run_missed`, `run_recovered`, `agent_offline`, `agent_online`, `restore_finished` and `restore_failed`. |

`email:`

| Key | Default | Meaning |
|---|---|---|
| `host` | none | Required. |
| `port` | by `security` | 587 for `starttls`, 465 for `tls`, 25 for `none`. |
| `security` | `starttls` | `starttls`, `tls` or `none`. A login over `none` is refused unless the host is `localhost` or a loopback address. |
| `username` | none | Optional. Needs a password. |
| `password` | none | Also `password_file`. |
| `from` | none | Required. An e-mail address, optionally with a display name. |
| `to` | none | Required. A list of at least one address. |

`webhook:`

| Key | Default | Meaning |
|---|---|---|
| `url` | none | Required. An `http` or `https` URL. |
| `signing_secret` | none | Optional. Signs the payload. Also `signing_secret_file`. |

### `encryption`

| Key | Default | Meaning |
|---|---|---|
| `recipients` | none | Extra age public keys. Every new archive is encrypted to them as well as to the hub's key. Each must be a valid age recipient. A hub accepts only X25519 keys (`age1...`) here, because post-quantum keys cannot be combined with its own key; from `1.0.0-rc.2` on it refuses them on start and reload. A standalone agent accepts post-quantum keys, if all its keys are post-quantum. |
| `agents` | none | Extra keys for the archives of single hosts, a list of `name` and `recipients`. See below. |
| `keep_private_key` | `true` | Whether the hub keeps its private key after you have shown it once. See [Security](/hortix/guide/security/). |

#### `encryption.agents`

:::note[New in 1.0.0-rc.2]
Encryption keys per host are new in `1.0.0-rc.2`. They need a hub on `1.0.0-rc.2`; a host that still runs `1.0.0-rc.1` gets them too, because the hub adds them to the policy it sends.
:::

Each entry gives one host keys of its own. Archives of that host are encrypted to them as well as to the hub's key and the keys in `encryption.recipients`. Nothing is removed from any archive.

```yaml
encryption:
  recipients:
    - age1...            # every archive, as before
  agents:
    - name: shop-prod    # the host's name as shown in the hub
      recipients:
        - age1...        # the customer's key
```

| Key | Meaning |
|---|---|
| `name` | Required. The host's name. It is unique within the file. |
| `recipients` | Required, not empty. Each must be an X25519 age recipient (`age1...`). |

- **Matching** is by name: exact, case-sensitive, against hosts that are not revoked. If no host has the name yet, the entry waits and applies when a host enrolls under that name or is renamed to it.
- **Revoked hosts.** A revoked host matches no entry, but the entry stays tied to the name. Remove a host's entry when you revoke the host. Names default to the host name and can collide, so the next host that enrolls under that name, or is renamed to it, would get the keys.
- **Ambiguity.** If more than one active host has the name, the keys apply to **none** of them, so that one customer's key never ends up on another customer's archives. Each of those hosts shows the problem "encryption keys from the config file match more than one host named `<name>`; rename the hosts" on its page. Rename the hosts to make the name unique.
- **Order.** The keys of an archive are the hub's key, then `encryption.recipients`, then the host's keys from the file, then the keys added on the host's page. A key that appears twice counts once.
- **Format.** Per-host keys must be X25519 keys (`age1...`). Post-quantum keys (`age-keygen -pq`, `age1pq...`) are refused for hosts, because they cannot be combined with the hub's key in one archive. On the host's page you can add up to 32 keys, one per line.
- **Log.** The hub logs when a host starts getting an entry's keys (after an enrollment, a rename or the revoke of a namesake), warns when an enrollment or a rename makes a name ambiguous, and at start and on every reload lists each entry that matches no host.
- The entries are read again on every reload. Removing an entry removes its keys from the next archives of that host: an online host gets the change right away, an offline one when it reconnects. Archives already made keep the keys they were made with. In the web interface, keys from the file show as **Managed by config** and cannot be removed there.

### `users`

A list of users managed by the file.

| Key | Meaning |
|---|---|
| `username` | Required. 1 to 64 characters of letters, digits, `.`, `_`, `@` and `-`. Unique, ignoring case. |
| `role` | Required. `admin` or `viewer`. |
| `password` | Required. At least 10 characters. Also `password_file`. |

### `credentials`

A list of database logins that `hortix.db.credential` labels refer to.

| Key | Meaning |
|---|---|
| `id` | Required. Same rules as a target id. |
| `user` | Required. |
| `password` | Required. Also `password_file`. |
| `jobs` | Job names that may use the credential on a standalone agent. Without it no job gets the credential. A hub ignores it. |

## Environment overrides

Any single value outside a list can be set as `HORTIX_<PATH>`: the path in upper case, with dots turned into underscores. A variable that is empty counts as not set. The environment wins over the file. Lists (`targets`, `policies`, `notifications`, `users`, `credentials`, `encryption.recipients`, `encryption.agents`) cannot be set this way.

| Variable | Key | Short name |
|---|---|---|
| `HORTIX_HUB_LISTEN` | `hub.listen` | |
| `HORTIX_HUB_GRPC_LISTEN` | `hub.grpc_listen` | |
| `HORTIX_HUB_GRPC_PUBLIC_ADDR` | `hub.grpc_public_addr` | |
| `HORTIX_HUB_PUBLIC_URL` | `hub.public_url` | |
| `HORTIX_HUB_DATA_DIR` | `hub.data_dir` | `HORTIX_DATA_DIR` |
| `HORTIX_HUB_SECRET_KEY` | `hub.secret_key` | `HORTIX_SECRET_KEY` |
| `HORTIX_HUB_METRICS_TOKEN` | `hub.metrics_token` | |
| `HORTIX_HUB_MISSED_GRACE` | `hub.missed_grace` | |
| `HORTIX_AGENT_NAME` | `agent.name` | |
| `HORTIX_AGENT_HUB_URL` | `agent.hub_url` | `HORTIX_HUB_URL` |
| `HORTIX_AGENT_ENROLL_TOKEN` | `agent.enroll_token` | `HORTIX_ENROLL_TOKEN` |
| `HORTIX_AGENT_DATA_DIR` | `agent.data_dir` | `HORTIX_DATA_DIR` |
| `HORTIX_AGENT_TIMEZONE` | `agent.timezone` | |
| `HORTIX_AGENT_HELPER_IMAGE` | `agent.helper_image` | `HORTIX_HELPER_IMAGE` |
| `HORTIX_AGENT_DISCOVERY_INTERVAL` | `agent.discovery_interval` | |
| `HORTIX_ENCRYPTION_KEEP_PRIVATE_KEY` | `encryption.keep_private_key` | |

When both the long name and the short name are set, the long name wins. `HORTIX_DATA_DIR` sets the hub's and the agent's data directory at once.

## Other variables

| Variable | Used by | Meaning |
|---|---|---|
| `HORTIX_CONFIG` | every mode | Path of the config file. |
| `HORTIX_AGENT_ID` | `backup`, `restore`, `archive` | The id the command-line commands store archives under. Without it, `backup` and `restore` write a random UUID to `agent-id` in the data directory the first time. `archive list` does not create one: it fails with "no agent id on this host yet; run a backup first or set HORTIX_AGENT_ID". 1 to 64 letters, digits, `.`, `_` or `-`, starting with a letter or digit. |
| `HORTIX_S3_ENDPOINT` | `backup`, `restore`, `archive` | Host and port of the S3 service used by the command-line commands. See below. |
| `HORTIX_S3_REGION` | same | The bucket's region. |
| `HORTIX_S3_BUCKET` | same | The bucket. Required when `HORTIX_S3_ENDPOINT` is set. |
| `HORTIX_S3_PREFIX` | same | A folder inside the bucket. |
| `HORTIX_S3_ACCESS_KEY` | same | Required when `HORTIX_S3_ENDPOINT` is set. |
| `HORTIX_S3_SECRET_KEY` | same | Required when `HORTIX_S3_ENDPOINT` is set. |
| `HORTIX_S3_PATH_STYLE` | same | `true` or `false`. |
| `HORTIX_S3_INSECURE` | same | `true` or `false`. |
| `DOCKER_HOST` | every mode | The Docker daemon to talk to. Default: the local socket. |

The command-line commands `backup`, `restore` and `archive` do not read the config file. They take their storage target from the `HORTIX_S3_*` variables. **That S3 target exists only when `HORTIX_S3_ENDPOINT` is set.** With the variable unset, these commands have no target: `backup` keeps the archive in the data directory, and `archive list` prints "no targets configured". Setting only a bucket and keys is not enough. Use the endpoint of your provider, or `s3.amazonaws.com` for Amazon S3.

The data directory of those commands is `HORTIX_DATA_DIR` (default `/var/lib/hortix`), and the helper image is `HORTIX_HELPER_IMAGE`. Most command flags can also be set as `HORTIX_<FLAG>`. [Command line](/hortix/reference/command-line/#flags-from-the-environment) lists which.

---
title: redis
description: The redis role installs Redis from packages.redis.io pinned to one major series, as the default instance or as one instance per environment on a port or a unix socket.
sidebar:
  order: 23
---

The `redis` role installs `redis-server` of one major series from `packages.redis.io` and runs it either as the package's default instance or as one instance per environment (`redis-server@<name>`), each with its own config, data directory and log. A run with nothing to do changes nothing; only an instance whose config changed is restarted.

**Fresh servers only.** The role installs Redis; it does not migrate an existing server. To move data to a new host, take a snapshot (`redis-cli --rdb` or the instance's `dump.rdb`) and load it on the new server while Redis is stopped.

## Key variables

| Variable | Default | Meaning |
|---|---|---|
| `redis_version` | `"8"` | Major series. The role pins apt to it, and Ubuntu's Redis packages out. |
| `redis_bind_address` | `127.0.0.1` | Address of the default instance and of every port instance. |
| `redis_password` | empty | `requirepass` of the default instance; empty for none. |
| `redis_maxmemory`, `redis_maxmemory_policy` | empty, `noeviction` | Memory limit (for example `256mb`) and eviction policy of the default instance. |
| `redis_persistence` | `rdb` | `rdb`, `aof` or `none`. |
| `redis_instances` | `[]` | One entry per instance; replaces the default instance when not empty. |
| `redis_apt_url`, `redis_apt_suite`, `redis_apt_key_url`, `redis_apt_key_fingerprint` | the vendor's | Repository and key; the suite is the host's release codename. |

All variables: [redis in the reference](/infra-collection/reference/variables/#redis).

## The default instance

While `redis_instances` is empty, the package's `redis-server` runs on `redis_bind_address:6379` with the settings above.

```yaml
- hosts: cache
  become: true
  roles:
    - role: noixdev.infra.redis
      vars:
        redis_password: "{{ vault_redis_password }}"
        redis_maxmemory: 256mb
        redis_maxmemory_policy: allkeys-lru
```

## One instance per environment

Each entry of `redis_instances` becomes `redis-server@<name>`. The package's own `redis-server` service is stopped and disabled.

| Key | Meaning |
|---|---|
| `name` | Required. `^[a-z0-9_-]+$`, at most 26 characters (it becomes the group `redis-<name>`). |
| `port` | TCP port on `redis_bind_address`, 1 to 65535. |
| `unixsocket` | `true` for a socket instance at `/run/redis-<name>/redis.sock`. |
| `password` | `requirepass`; empty or left out for none. |
| `maxmemory`, `maxmemory_policy`, `persistence` | As for the default instance (`noeviction` and `rdb` by default). |
| `clients` | System users allowed on the socket (socket instances only). |

Every entry has exactly one of `port` and `unixsocket`. Names, ports and clients are checked before anything changes: a duplicate name or port, both or neither of `port` and `unixsocket`, `unixsocket: false`, `clients` on a port instance, a name that is too long, a port out of range and a client that does not exist as a system user all stop the run with a message that names the entry.

```yaml
redis_instances:
  - name: production
    port: 6380
    password: "{{ vault_redis_production }}"
  - name: staging
    unixsocket: true
    password: "{{ vault_redis_staging }}"
    maxmemory: 256mb
    clients: [app_staging]
```

### Socket groups and `clients`

A socket instance runs with the group `redis-<name>`. The socket (`redis:redis-<name>`, mode `0660`) and its runtime directory belong to that group, and `clients` are added to it, so a user in `clients` can open the socket and nobody else can. The users must exist already; the role does not create them, and it never removes a user from the group.

A process gets its groups when it starts. One that runs already when its user is added to `clients` (php-fpm, a queue worker) gets `Permission denied` on the socket until it restarts, so restart it after the role's first run for that user.

### Port instances need a password

A port instance listens on `redis_bind_address`, which is the loopback address by default. **Without a password every local user can use it.** Give each port instance a `password`, or use a socket instance with `clients`, whose access follows the group.

### When an instance leaves the list

An instance that leaves `redis_instances` is stopped and disabled. Its data directory (`/var/lib/redis/<name>`), config, log, group and group members stay; remove them by hand if you do not need them. Logs are `/var/log/redis/redis-server-<name>.log`, so the package's logrotate rule rotates them.

## Another series, or a server from elsewhere

Before any change the role refuses:

- an installed `redis-server` of another series (Ubuntu 24.04 ships 7):

  ```
  redis: installed redis-server 5:7.0.15-1ubuntu0.24.04.5 is series 7, redis_version is 8; a series change is a separate, deliberate step
  ```

- a `redis-server` that does not come from `packages.redis.io`, **even of the pinned series** (Ubuntu 26.04's own package is 8): `the role manages Redis's own packages only`.

Remove the installed package yourself after checking what depends on it (and after a snapshot of its data), then run the role.

The role pins Ubuntu's `redis`, `redis-server`, `redis-tools` and `redis-sentinel` to priority -1 in `/etc/apt/preferences.d/redis`, so they are never installed, even when a run cannot reach `packages.redis.io` and its package lists are missing: the install then fails instead, and the next run refreshes the lists.

## Gotchas

- **Secrets stay out of the logs.** Passwords are only in the config files (mode `0640`) and in tasks that do not log them.
- **A changed password restarts that instance.** The restart is a handler that runs when the role applies the configs, before the role finishes, so the new password is live for the tasks that follow in the play.
- **Redis 8 modules are loaded.** The configs load the modules the package ships (JSON, search, bloom, time series), as the package's own config does.

---
title: mariadb
description: The mariadb role installs MariaDB from mariadb.org pinned to one series, with its databases and users; the listed password and exact privileges are enforced on every run.
sidebar:
  order: 24
---

The `mariadb` role installs `mariadb-server` of one major.minor series from `mariadb.org`'s apt repository, configures the listen address and extra server settings, and creates databases and users. A run with nothing to do changes nothing.

**Fresh servers only.** The role installs a server; it does not take over or migrate one. To move an existing database to a new host, dump it (`mariadb-dump`) on the old one and import the dump on the new one.

**MariaDB and MySQL do not share a host.** The role refuses a host with MySQL installed, and the [`mysql`](/infra-collection/guide/mysql/) role refuses one with MariaDB. Use one of them per host.

## Key variables

| Variable | Default | Meaning |
|---|---|---|
| `mariadb_version` | `"11.8"` | Series (major.minor; 11.8 is the current LTS). |
| `mariadb_bind_address` | `127.0.0.1` | The server listens here on port 3306 only. |
| `mariadb_settings` | `{}` | More settings under `[mysqld]`, for example `innodb_buffer_pool_size: 1G`. `bind-address`, `port` and `socket` belong to the role and are refused. |
| `mariadb_databases` | `[]` | Databases: `name`, `encoding` (`utf8mb4`), `collation` (`utf8mb4_unicode_ci`). |
| `mariadb_users` | `[]` | Users: `name`, `password` (required), `host` (`localhost`), `privileges`. |
| `mariadb_apt_url`, `mariadb_apt_suite`, `mariadb_apt_key_url`, `mariadb_apt_key_fingerprint` | the vendor's | Repository and key. |

All variables: [mariadb in the reference](/infra-collection/reference/variables/#mariadb).

```yaml
- hosts: db
  become: true
  roles:
    - role: noixdev.infra.mariadb
      vars:
        mariadb_settings:
          innodb_buffer_pool_size: 1G
        mariadb_databases:
          - name: app_production
        mariadb_users:
          - name: app_production
            password: "{{ vault_mariadb_app_production }}"
          - name: report
            password: "{{ vault_mariadb_report }}"
            privileges: ["app_production.*:SELECT"]
```

`root` has no password and logs in through the unix socket only. The role itself connects that way.

## Databases

A database is created when missing. One that exists already keeps its charset; the role does not alter it. The collation must belong to the encoding. A database that leaves the list stays.

## Users

On every run the role sets each listed user's **password and exactly the listed privileges**: a changed password reaches the server, and a grant added by hand is revoked. Privileges are strings `"<db>.<table>:<privs>"`, each `<db>.<table>` once. They default to `["<name>.*:ALL"]` when `mariadb_databases` lists a database of the user's name; otherwise `privileges` is required.

Names are literal. In `<db>.*` the role escapes `_` and `%`, which the server would read as wildcards, so `app_production.*` covers `app_production` and not `appXproduction`.

Limits to know:

- **Users that leave the list stay**, with their grants.
- **Role grants and PROXY grants are not revoked.** Only the listed privileges are enforced; roles and PROXY privileges given by hand stay.
- The server's own accounts (`root`, `mysql`, `mariadb.sys`) cannot be listed.
- Passwords are never printed: the task that sets them runs without logging. The task that sets the privileges shows each user's name, so a privilege the server does not know (a typo such as `SELEKT`) stops the run at that user with the server's message.

## Another series, or a server from elsewhere

Before any change the role refuses:

- an installed `mariadb-server` of another series (Ubuntu 24.04 ships 10.11):

  ```
  mariadb: installed mariadb-server 1:10.11.14-0ubuntu0.24.04.1 is series 10.11, mariadb_version is 11.8; a series change is a separate, deliberate step
  ```

  A series change is a separate, deliberate step: dump, remove the old server, run the role, import.
- a server that does not come from `mariadb.org`, **even of the pinned series** (Ubuntu 26.04's own package is 11.8): `the role manages MariaDB's own packages only`. Remove the distro's server first (after a dump).
- a host with MySQL installed.

## Gotchas

- **The listen address is one address.** Set `mariadb_bind_address` to a private address, not a public one; the role opens no firewall.
- **Ubuntu's MariaDB packages are pinned out host-wide.** The role pins Ubuntu's `mariadb-*`, `libmariadb*`, `libmysqlclient18` and `mysql-common` to priority -1 in `/etc/apt/preferences.d/mariadb`. Software that needs the distro's versions of them cannot be installed on the same host.
- **An unknown setting stops the run.** The config is checked with the server before it is written, so a typo does not take the server down at the restart.
- **A changed config restarts MariaDB** (a handler, at the end of the config step).

---
title: mysql
description: The mysql role installs MySQL Community Server from MySQL's apt repository pinned to one series (amd64 only), with its databases and users; the listed password and exact privileges are enforced.
sidebar:
  order: 25
---

The `mysql` role installs MySQL Community Server of one major.minor series from MySQL's apt repository (`repo.mysql.com`), configures the listen address and extra server settings, and creates databases and users. It works like the [`mariadb`](/infra-collection/guide/mariadb/) role; read the differences below. A run with nothing to do changes nothing.

**Fresh servers only.** The role installs a server; it does not take over or migrate one. To move an existing database to a new host, dump it (`mysqldump`) on the old one and import the dump on the new one.

**MariaDB and MySQL do not share a host.** The role refuses a host with MariaDB installed, and the `mariadb` role refuses one with MySQL.

## What differs from MariaDB

- **amd64 only.** MySQL's apt repository has amd64 packages only. The role refuses any other architecture before it changes anything: `mysql: this host is <arch>; MySQL's apt repository has amd64 packages only`.
- **Ubuntu's MySQL packages are pinned out host-wide.** The role pins Ubuntu's `mysql-*` and `libmysqlclient*` packages to priority -1 in `/etc/apt/preferences.d/mysql`. Software that needs the distro's `libmysqlclient` cannot be installed on the same host.
- **Accounts use `caching_sha2_password`.** MySQL 8.4 does not load `mysql_native_password` by default; clients must support the default plugin.
- **The X protocol listens on the bind address too** (port 33060), through `mysqlx-bind-address`.
- `root` logs in through the unix socket only (`auth_socket`), with no password.

## Key variables

| Variable | Default | Meaning |
|---|---|---|
| `mysql_version` | `"8.4"` | Series (major.minor; 8.4 is an LTS). |
| `mysql_bind_address` | `127.0.0.1` | The server listens here on port 3306, and the X protocol on 33060. |
| `mysql_settings` | `{}` | More settings under `[mysqld]`. `bind-address`, `mysqlx-bind-address`, `port` and `socket` belong to the role and are refused. |
| `mysql_databases` | `[]` | Databases: `name`, `encoding` (`utf8mb4`), `collation` (`utf8mb4_unicode_ci`). |
| `mysql_users` | `[]` | Users: `name`, `password` (required), `host` (`localhost`), `privileges`. |
| `mysql_apt_component` | `mysql-<version>-lts` | Component of the series in the repository. |
| `mysql_apt_url`, `mysql_apt_suite`, `mysql_apt_key_url`, `mysql_apt_key_fingerprint` | the vendor's | Repository and key. |

All variables: [mysql in the reference](/infra-collection/reference/variables/#mysql).

```yaml
- hosts: db
  become: true
  roles:
    - role: noixdev.infra.mysql
      vars:
        mysql_databases:
          - name: app_production
        mysql_users:
          - name: app_production
            password: "{{ vault_mysql_app_production }}"
          - name: report
            password: "{{ vault_mysql_report }}"
            privileges: ["app_production.*:SELECT"]
```

## Databases and users

Databases are created when missing and keep their charset when they exist; the collation must belong to the encoding. On every run the role sets each listed user's **password and exactly the listed privileges** (`"<db>.<table>:<privs>"`, each `<db>.<table>` once; the default is `["<name>.*:ALL"]` for a user whose name is a listed database, otherwise `privileges` is required). `_` and `%` in `<db>.*` are escaped, so names are literal.

- **Databases and users that leave a list stay.**
- **Role grants and PROXY grants are not revoked.** Only the listed privileges are enforced.
- The server's own accounts (`root`, `mysql.sys`, `mysql.session`, `mysql.infoschema`, `debian-sys-maint`) cannot be listed.
- Passwords are never printed. A privilege the server does not know (a typo such as `SELEKT`) stops the run at that user, with the user's name and the server's message.

## Another series, or a server from elsewhere

Before any change the role refuses an installed MySQL server of another series (a series change is a separate, deliberate step, with the message the role prints):

```
mysql: installed mysql-server 8.0.45-0ubuntu0.24.04.1 is series 8.0, mysql_version is 8.4; a series change is a separate, deliberate step
```

It also refuses a server that does not come from MySQL's repository, even of the pinned series (`the role manages MySQL's own packages only`), and a host with MariaDB. Dump, remove the old server, run the role, import.

## Gotchas

- **Use a private bind address.** The role opens no firewall; the X protocol port follows the bind address.
- **The address is set before MySQL is installed.** MySQL's own config sets no address (the server would listen on every interface), so the role writes `bind-address` and `mysqlx-bind-address` first. A first run that stops before the end (at an unknown setting, say) leaves the server on the bind address only.
- **An unknown setting stops the run.** The config is validated before the server restarts.

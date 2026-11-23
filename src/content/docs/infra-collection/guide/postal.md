---
title: postal
description: The postal role runs Postal, a mail delivery platform for sending through an API and SMTP, in Docker Compose behind Traefik, with its own or your MariaDB, tracking domains, spam and virus checks, a takeover of an existing installation and updates with a backup first.
sidebar:
  order: 32.5
---

The `postal` role runs [Postal](https://docs.postalserver.io/), a mail delivery platform that apps and customers send transactional and bulk mail through, over its HTTP API or SMTP. It runs as one compose project in `postal_dir` (`/opt/postal`): Postal's web server, SMTP server and worker, and, if you choose them, a MariaDB container, rspamd and ClamAV. The images are pinned. The web interface, the API and the tracking links are reached only through [Traefik](/infra-collection/guide/traefik/); SMTP listens on the host. The role installs on a new host, takes over an existing installation, backs up before every update and rolls back on its own when an update fails. It is meant to run unattended, for example every night from a scheduler. A run with nothing to do changes nothing.

**Requires Docker, an x86_64 host and Traefik.** Run the [`docker`](/infra-collection/guide/docker/) role before it, or install Docker yourself; the role checks for it before it changes anything and never installs it. Postal's image exists for x86_64 only, so the role refuses any other host. Postal wants a server of its own with at least 4 GB of RAM and 2 cores (ClamAV needs about 1.5 GB more), and outgoing port 25 open to the internet, or a relay ([Relays](#relays)). The [`traefik`](/infra-collection/guide/traefik/) role must be there for the web interface, the API and the certificates.

## Key variables

| Variable | Default | Meaning |
|---|---|---|
| `postal_version` | pinned release | Postal tag, `X.Y.Z`, 3.0.0 or newer; no `latest`. Newer than the installed version updates, older is refused. |
| `postal_web_hostname` | required | Host name of the web interface and the API. |
| `postal_smtp_hostname` | the web host name | Host name of the SMTP server and its certificate. |
| `postal_dns_domain` | required | Domain Postal's own DNS names are derived from, see [DNS records](#dns-records). |
| `postal_db_password` | required | Password of Postal's database user. Keep it in a vault. |
| `postal_database` | `mariadb` | Where the data lives, see [Database modes](#database-modes). |
| `postal_signing_key`, `postal_rails_secret_key` | `""` | The keys of the installation, see [Keys](#keys). |
| `postal_admin_email`, `postal_admin_password` | `""` | The first admin, see [The first admin](#the-first-admin). |
| `postal_traefik_entrypoints`, `postal_traefik_ui_entrypoints` | `[]`, the API's | Entrypoints of the API and of the web interface, see [API and web interface](#api-and-web-interface). |
| `postal_smtp_tls` | `traefik` | Certificate of STARTTLS, see [SMTP](#smtp). |
| `postal_spam`, `postal_clamav` | `none`, `false` | Spam and virus checks, see [Spam and virus checks](#spam-and-virus-checks). |
| `postal_backups_keep` | `3` | Backups kept before updates. |
| `postal_health_timeout` | `300` | Seconds to wait until Postal is healthy. |
| `postal_rollback_timeout` | `postal_health_timeout` | Seconds a rollback waits for the previous version. |

See the [variable reference](/infra-collection/reference/variables/#postal) for the full list.

```yaml
- hosts: mail
  become: true
  roles:
    - role: noixdev.infra.docker
    - role: noixdev.infra.traefik
      vars:
        traefik_acme_email: ops@example.test
        traefik_dns_env:
          HETZNER_API_TOKEN: "{{ vault_dns_token }}"
        traefik_acme_http_resolver: true
        traefik_entrypoints:
          - name: web
            port: 80
            redirect_to: websecure
          - name: websecure
            port: 443
            bind: [192.0.2.10]
            tls: true
            as_default: true
          - name: tailnet
            port: 8443
            host_port: 443
            bind: [100.64.0.10]
            tls: true
    - role: noixdev.infra.postal
      vars:
        postal_web_hostname: postal.example.test
        postal_dns_domain: postal.example.test
        postal_db_password: "{{ vault_postal_db_password }}"
        postal_signing_key: "{{ vault_postal_signing_key }}"
        postal_rails_secret_key: "{{ vault_postal_rails_secret_key }}"
        postal_admin_email: admin@example.test
        postal_admin_password: "{{ vault_postal_admin_password }}"
        postal_traefik_entrypoints: [websecure]
        postal_traefik_ui_entrypoints: [tailnet]
        postal_spam: rspamd
        postal_rspamd_password: "{{ vault_postal_rspamd_password }}"
```

The `vault_` variables are placeholders for values kept in an Ansible Vault. On a first install leave the two keys out: the role generates them, and you copy them into the vault afterwards ([Keys](#keys)). The API and the tracking links are public on `websecure`; the web interface answers only on the `tailnet` entrypoint, bound to the host's Tailscale address.

## DNS records

The role changes no DNS. At the end of an install it prints the records to set, with `<address>` for the host's public IPv4 address (A) and IPv6 address (AAAA):

| Record | Purpose |
|---|---|
| `postal.example.test` A/AAAA | The web interface and the API (and `postal_smtp_hostname`, if it differs). |
| `mx.postal.example.test` A/AAAA | The MX host your users point their domains at. |
| `spf.postal.example.test` TXT `v=spf1 ip4:<address> ~all` | The SPF record your users include (add `ip6:` for IPv6). |
| `rp.postal.example.test` A, MX and TXT, and `postal._domainkey.rp.postal.example.test` TXT | The return-path domain with its SPF and DKIM record. The DKIM record is printed in full; longer than 255 characters, publish it as a split TXT record. |
| `routes.postal.example.test` MX | Incoming mail for routes. |
| `track.postal.example.test` A (or a CNAME to the web host) | Open and click tracking. |
| PTR of `<address>` | At your provider: the reverse record to the HELO host name (by default `postal_smtp_hostname`). |

The names come from `postal_dns_domain`; `postal_dns` overrides single ones (`mx_records`, `spf_include`, `return_path_domain`, `route_domain`, `track_domain`, `helo_hostname`, `dkim_identifier`, `dkim_key_size`, `custom_return_path_prefix`). The records of each sending domain (its SPF include, DKIM and return path) are shown in Postal's web interface when you add the domain there.

## Database modes

`postal_database` chooses where the data lives:

| Mode | Where | Needs |
|---|---|---|
| `mariadb` (default) | A MariaDB container of the project, its data in `<postal_data_dir>/mariadb`, published on `127.0.0.1:3307` (`postal_mariadb_port`). | `postal_db_password`. The role creates the user. |
| `mariadb_external` | A MariaDB server of your own, 10.6 or newer. | `postal_db_host`, `postal_db_password`; optionally `postal_db_port` (`3306`) and `postal_db_user` (`postal`). |

**The mode is fixed at install**, and for an external server its host; a run with another one is refused. MySQL is not supported by Postal.

An external server must be reachable from the host and from Traefik's Docker network (the web server runs there). Postal keeps every mail server's messages in a database of its own (`postal-1`, `postal-2`, ...), so its user needs all privileges on the main database and on that prefix. Create the user with:

```sql
CREATE USER 'postal'@'%' IDENTIFIED BY '<password>';
GRANT ALL PRIVILEGES ON `postal`.* TO 'postal'@'%';
GRANT ALL PRIVILEGES ON `postal-%`.* TO 'postal'@'%';
```

Every run logs in, checks the server's version and both grants before it changes anything, and names what is missing. The password must not contain a double quote or a backslash, which Postal cannot read. `postal_db_name` and `postal_message_db_prefix` (both `postal`) fit an installation that used other names.

## Keys

An installation has two keys: the signing key (`signing.key`, which signs the DKIM record of the return-path domain and webhooks) and the Rails secret (sessions). On a fresh install with `postal_signing_key` and `postal_rails_secret_key` empty, the role generates both, never rewrites them, and says so in its output. **Copy them into your vault** right after the install: `<postal_dir>/config/signing.key` into `postal_signing_key`, and `rails.secret_key` of `<postal_dir>/config/postal.yml` into `postal_rails_secret_key`. A new host or a restore needs them, and a new signing key breaks the published DKIM record.

On an installation, a given key that differs from the installed one is refused before any change, so a wrong vault value cannot replace it. To rotate a key on purpose, write the new one into `<postal_dir>/config` yourself (for the signing key, publish its DKIM record from `docker compose run --rm runner postal default-dkim-record`), then run the role with it.

The secrets (the database password, the keys, rspamd's password, the OIDC secret) are in files of mode `0440` in `<postal_dir>/config`, which the containers read, never in the compose file, in the output of a run or in a process list.

## The first admin

With `postal_admin_email` and `postal_admin_password`, an install creates the first admin, once, when Postal has no user yet; the role never changes it afterwards. Without them, create one yourself:

```sh
cd /opt/postal && docker compose run --rm runner postal make-user
```

Then log in to the web interface and create the organization, the mail server, its domains and its credentials there. Organizations, servers, domains, routes, webhooks and IP pools are Postal's data, not the role's.

Postal's own mail (password resets, notifications) goes through `postal_mail` (`host`, `port`, `username`, `password`, `from_name`, `from_address`). Without a `host`, those mails do not go out. A credential of a mail server on this Postal, through the submission port, is a common choice.

## API and web interface

Postal's web server carries the API, the web interface and the tracking links. The role gives Traefik routers of their own for each, so you can keep the web interface off the internet:

| Router | Serves | Entrypoints | Middlewares |
|---|---|---|---|
| `postal-api` | `/api/` and `/.well-known/jwks.json` (the key for webhook signatures) on `postal_web_hostname` | `postal_traefik_entrypoints` | `postal_traefik_middlewares` |
| `postal-ui` | everything else on `postal_web_hostname` | `postal_traefik_ui_entrypoints` (default: the API's) | `postal_traefik_ui_middlewares` |
| `postal-track` | the tracking domains, see [Tracking](#tracking) | `postal_traefik_entrypoints` | `postal_traefik_track_middlewares` |

On an entrypoint the web interface does not listen on, its paths have no router and answer 404. Empty entrypoints use Traefik's default ones. The split is Traefik's: other containers on Traefik's network reach the web server directly, so keep that network to the services you trust.

**No challenge middleware on these routers.** Apps call the API without a browser, and mail clients open tracking links without solving a challenge, so a middleware such as [Anubis](/infra-collection/guide/anubis/) breaks them. A [WAF](/infra-collection/guide/waf/) can sit in front; raise its body limit for the API, as messages with attachments are large requests.

## Tracking

Postal rewrites links and adds a pixel for open and click tracking. Its own tracking domain (`track.<postal_dns_domain>`) and `postal_track_hostnames` use the entrypoint's certificates.

A sending domain can use a tracking domain of its own, for example `click.customer.example`: add it in Postal's web interface and point a CNAME from it to `track.<postal_dns_domain>`. Once Postal has verified the CNAME, the **next run of the role** adds the domain to Traefik with a certificate of its own. Domains that Postal has not verified are left out, so a broken CNAME does not use up ACME attempts.

Customer domains lie outside your DNS zone, so their certificates need HTTP-01: set `traefik_acme_http_resolver: true` on the `traefik` role (or use `traefik_acme_challenge: http`), port 80 must be reachable from the internet, and `postal_traefik_track_cert_resolver` (`http`) must name that resolver. The role does not check the name; with a wrong one Traefik serves those domains without a valid certificate. A domain without SSL in Postal gets `http://` links, which the `web` entrypoint redirects to HTTPS.

## SMTP

Postal's SMTP server listens on the host, on `postal_smtp_port` (`25`, mail from other servers and from your apps) and on `postal_smtp_submission_port` (`587`, for apps whose provider blocks outgoing port 25; `0` switches it off). It sees the real client addresses, IPv4 and IPv6.

`postal_smtp_tls` sets the certificate of STARTTLS:

- `traefik` (default): the certificate Traefik obtained for `postal_smtp_hostname` (a wildcard that covers it counts). When the SMTP host name differs from the web host name, the role adds a router for it so that Traefik obtains one. The role installs a script and a systemd timer that copy it twice a day from Traefik's storage (`postal_traefik_acme_file`) and restart the SMTP services when it changed; a renewal is picked up within about 13 hours. The first run waits for the certificate and fails with a message when none comes.
- `files`: `postal_smtp_tls_cert` (with its chain) and `postal_smtp_tls_key`, files on the host, copied on every run of the role. A renewal reaches Postal on the next run, so run the role on a schedule or from your ACME client's deploy hook.
- `"off"`: no STARTTLS. Quote it: unquoted, YAML reads `off` as a boolean, which the role refuses.

`postal_max_message_size` (14 MB) limits a message; with the own MariaDB the role sizes its log for it.

### Relays

Where outgoing port 25 is blocked, send through a relay: `postal_smtp_relays: ["smtp://relay.example.test:587?ssl_mode=Auto"]`. Give host names, not IP addresses: Postal finds no endpoint for an address.

### IP pools

With `postal_use_ip_pools: true` Postal sends from the pools you set up in its web interface. The addresses must exist on the host; the role adds none.

## Spam and virus checks

- `postal_spam: rspamd` runs rspamd in the project and lets Postal check incoming mail with it. Set `postal_rspamd_password`: without it, rspamd's controller trusts every client that reaches it.
- `postal_clamav: true` runs ClamAV for virus checks. It needs about 1.5 GB of RAM more and downloads about 113 MB of signatures on its first start; on a slow link raise `postal_health_timeout`.

Their data is not backed up; signatures and rules come back on start.

## More settings

- `postal_oidc`: single sign-on through OpenID Connect (Postal's `oidc` section). The login page then offers the provider; local logins stay unless you switch them off.
- `postal_gelf`: Postal's logs over GELF (`host`, `port`, `facility`), for example to Graylog. `127.0.0.1` reaches the SMTP server and the worker, which run on the host's network, but not the web server.
- `postal_worker_replicas` and `postal_worker_threads`: more workers. Only the first worker has a health check; the others count as healthy while they run.
- `postal_settings` and `postal_config_extra`: more of Postal's configuration. The keys the role sets itself are refused.

## Taking over an existing installation

The role takes over a Postal installation (v2 or v3) on a new host: an install against a database that already holds Postal's data keeps that data and its users and upgrades it to `postal_version`. It needs the **keys of the old installation**, and refuses without them before it changes anything, because a new signing key would break the DKIM record your users published.

1. On the old server, stop taking mail (stop its SMTP server), let the worker send what is queued, then stop Postal.
2. Copy its keys into your vault: `signing.key` into `postal_signing_key` and `rails.secret_key` of `postal.yml` into `postal_rails_secret_key`.
3. Dump its databases, the main one and every message database:

   ```sh
   mariadb-dump --single-transaction --routines --databases postal \
     $(mariadb -N -e "SHOW DATABASES LIKE 'postal-%'") | gzip > postal.sql.gz
   ```

4. With the own MariaDB, copy the dump to the new host and set `postal_import_dump: /root/postal.sql.gz` (`.sql` or `.sql.gz`): the install loads it once, into an empty server. With an external server, load it into your server yourself.
5. Run the role with the keys and the same `postal_db_name` and `postal_message_db_prefix` as before, and pin at least the version the old installation ran: the role does not detect a database that a newer Postal migrated. Then move the DNS records to the new host.

## Data on a volume

`postal_data_dir` (`<postal_dir>/data`) holds the own MariaDB's data, the state of rspamd and ClamAV, and the `backups` of updates. It can be the mountpoint of a block volume that you mount with `base_mounts` of the [`base`](/infra-collection/guide/base/) role, with `postal_data_dir_mountpoint: true`: every run then fails unless it is mounted. Only an install creates the subdirectories, so a volume that is not mounted keeps the containers from starting instead of starting an empty Postal. A path with a comma is refused.

## States

Each run reads the host and picks one state: install (nothing there yet), update (`postal_version` is newer than the installed one), reconfigure (same version, but a setting differs) or noop. Every run checks that Postal is healthy: its containers and health servers, the login page through Traefik's network, an SMTP greeting (with STARTTLS offered when TLS is on), and a read of its main database and of a message database. A run without changes therefore stays red while the database is broken.

## Updates

A newer `postal_version` is an update; an older one is refused, because Postal cannot migrate its databases down. The run first checks that the backup directory has room for the databases and pulls the new image; when either fails, nothing changes and Postal keeps running. Then the role stops Postal's services one by one (the worker first, the web server last) and takes a backup in `<postal_data_dir>/backups/<time>-<from>-to-<to>/`:

- the compose file and the configuration with the keys;
- `databases/`, a complete dump of every Postal database, each read back.

Then it runs `postal upgrade` with the new version, starts Postal, which must be healthy within `postal_health_timeout` seconds, including the database check, and keeps the newest `postal_backups_keep` backups. Postal is down during the update.

### The marker of a failed update

A failed update is rolled back to the backup (the message databases are dropped, the main database is emptied, every dump is loaded) and the run fails. The role writes `update-failed` into `postal_dir`, which keeps it from trying that version again. Remove the file to retry, or pin another version. `postal_rollback_timeout` bounds the wait for the previous version.

When the rollback fails too, `update-failed` blocks every version, and the message says how to put the backup back by hand.

### A run that stopped during an update

A run that was killed or lost its connection leaves `update-in-progress` in `postal_dir`:

- **Stopped during the backup.** Nothing had changed yet. The next run removes the partial backup and updates.
- **Stopped after the backup.** Every run refuses and changes nothing. The message names both versions and the backup. Postal may be stopped, running the new version or half migrated, so look at it first, then choose:
  - Restore: set `postal_restore_interrupted: true` for one run. The role restores the backup and runs the previous version again. The run ends there; the next run, without the variable, tries the update again.
  - Or keep Postal as it is: check that it works, remove the marker (`rm <postal_dir>/update-in-progress`) and run the role again.

`postal_restore_interrupted` is refused when there is no such update. Remove it after the run.

### A failed install

A failed install leaves `install-incomplete`, and every later run refuses until you remove the partial installation. The message lists exactly what to remove (check first that nothing in it is worth keeping), then run the role again.

## Backups

The backups before updates stay on the host and are no replacement for scheduled, offsite backups. The role installs `/usr/local/sbin/postal-dump`, the same dump an update takes, for the [`backrest`](/infra-collection/guide/backrest/) role. Without an argument it writes `<postal_data_dir>/backups/latest`: one `.sql` file per database, `postal.yml` and `signing.key`. It replaces that directory only once everything is complete, and fails otherwise, so a broken dump never replaces a good one. Given another directory, it refuses one that exists and was not written by it (it marks its own with `.postal-dump`), so it never replaces a directory of other files. With an external MariaDB it logs in with `<postal_dir>/dump.cnf` (mode `0600`).

```yaml
backrest_apps:
  - name: postal
    requires_path: /opt/postal/compose.yaml
    dump:
      type: command
      command: /usr/local/sbin/postal-dump
      output: /opt/postal/data/backups/latest
```

Do not back up the files of the own MariaDB while it runs; the dump is the backup. It holds every secret of the installation, so keep the repository encrypted. To restore, put `postal.yml` and `signing.key` into `<postal_dir>/config` and load the dumps, as the message of a failed rollback describes.

## Gotchas

- **Copy the generated keys into a vault.** See [Keys](#keys).
- **Pin the exact release.** An update goes through the backup and the rollback above.
- **No downgrades.** A `postal_version` older than the installed one is refused before any change.
- **The database mode is for life.** Changing it, or the external server, is refused; decide before the first install.
- **Quote `"off"`** for `postal_smtp_tls`.
- **Customer tracking domains appear on the next run**, once Postal has verified their CNAME, and need the HTTP-01 resolver.
- **No challenge middleware** in front of the API or the tracking links.
- **Backups before updates are not offsite backups.** See [Backups](#backups).

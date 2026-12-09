---
title: Environment variables
description: Every environment variable the Pulsix manager, its commands, the worker and the Compose file read.
sidebar:
  order: 1
---

## Manager

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `PULSIX_DATABASE_URL` | yes | — | Connection string of the database service |
| `PULSIX_MASTER_KEY` | yes | — | 32 bytes as 64 hex characters; encrypts stored secrets |
| `PULSIX_PUBLIC_URL` | yes | — | Absolute URL users open in the browser; also used for passkeys and links in mails and in the agent install commands. It must start with lower-case `http://` or `https://`, name a host, and use only letters, digits and `. _ ~ : / % + = , -` (plus `[` `]`, only around an IPv6 host); user info, a query, a fragment and other characters make the manager refuse to start |
| `PULSIX_LISTEN` | no | `:8080` | HTTP listen address |
| `PULSIX_STATUS_DOMAIN` | no | — | A domain under which every [status page](/pulsix/user/status-pages/) also answers as `https://<page address>.<status domain>`, for example `status.example.com`. Needs a wildcard DNS record and a wildcard certificate (on the status port or on your reverse proxy). A plain domain name only: no scheme, port or wildcard; upper case and a trailing dot are accepted. Anything else stops the server at startup. See [Status pages](#status-pages) |
| `PULSIX_GRPC_LISTEN` | no | disabled (`:8444` in the Compose file) | Listen address for worker and agent connections. Set this (e.g. `:8444`) to accept any worker or agent at all |
| `PULSIX_GRPC_SERVER_NAME` | no | `pulsix-manager` (or the host part of `PULSIX_GRPC_LISTEN`, if it names one) | The name the certificate of the worker and agent endpoint is issued for. Every worker must set its `PULSIX_MANAGER_SERVER_NAME` to this value; the agent install command passes it on for you |
| `PULSIX_GRPC_PUBLIC_ADDR` | no | the host of `PULSIX_PUBLIC_URL` with the port of `PULSIX_GRPC_LISTEN` | `host:port` remote workers and agents connect to, as printed in the "Add worker" snippets and the agent install command. Set it when they reach the manager under another name or port than the browser does (for example through a separate load balancer). Only used with `PULSIX_GRPC_LISTEN` |
| `PULSIX_EMBEDDED_WORKER` | no | `0` | Run a built-in worker inside the manager for the `default` zone. Only for trusted single-tenant setups: its playbooks run next to the master key and database credentials. Connection tests only in the standard image. Requires `PULSIX_GRPC_LISTEN` |
| `PULSIX_JOB_MAX_ATTEMPTS` | no | `3` | How often a job is handed to a worker before it fails, when its worker keeps disappearing without reporting a result or Pulsix cannot prepare it because its database is briefly unavailable. Both count against the same limit. After a database failure Pulsix waits 30 seconds before the next attempt, doubling each time up to 5 minutes, so 3 attempts ride out about a minute and a half of database trouble |
| `PULSIX_RETEST_INTERVAL` | no | `1h` | How often the daily connection re-test scheduler checks for hosts due a test (the 24-hour cadence itself does not change) |
| `PULSIX_ITEM_EXPIRY` | no | `168h` | How long an item may deliver nothing, while its host keeps reporting, before it is forgotten: its current values, rule states and state history are removed and its open alerts close as *forgotten*. The same period also forgets a single value an item stopped sending while its other values keep arriving (shown as *No longer reported*), counted from the item's newest real reading. A host whose agent is offline keeps its values, even when checks from the Pulsix server keep running against it. Checked hourly, on one server only. At least `48h` (a shorter value stops the server from starting); `0` turns it off. The first check after an upgrade can forget many items at once and close many open alerts, each sending a close notification where closes are notified |
| `PULSIX_SAMPLE_RETENTION` | no | `90` | The longest time, in whole days (7 to 365), that measurements and state history are kept. Organizations can choose a shorter time, never a longer one; see [Retention](/pulsix/admin/configuration/retention/). A value outside the range stops the server from starting. The value is applied at every start and after a restore (give `restore` the same value; the Compose file passes it to both), and a failure to apply it stops the start. **Lowering it deletes the older data** right after the next start, at the latest within a day. If you changed the 90-day retention by hand in the database, set this to that value before upgrading, or the first start resets it to 90 and the older data is dropped. Every Pulsix server instance must use the same value |
| `PULSIX_SCHEDULE_TICK` | no | `15s` | How often schedules are checked. The minimum is `5s` |
| `PULSIX_AUTH_RATE_LIMIT` | no | `20` | How often one client address may fail to sign in per minute on each of the public sign-in endpoints (password login, second-factor verify, passkey login, invite acceptance), before further attempts from that address are answered with "too many attempts" for the rest of the minute. Successful sign-ins are never counted, so normal use never trips this. `0` switches the limit off — a value meant for test setups, not production |
| `PULSIX_TRUSTED_PROXIES` | no | — (Docker Compose: the bundled proxy's address) | Comma-separated list of the reverse proxies' addresses or networks. Only for requests from these is the forwarded client address believed. It is used for webhook allowlists, rate limits and the activity log. **Behind a reverse proxy, set it** — otherwise every caller looks like the proxy and webhook allowlists never match. Leave it empty when Pulsix is reached directly |
| `PULSIX_NOTIFY_ALLOW_CIDRS` | no | — | Comma-separated addresses or networks that notification webhooks may reach although they are normally refused: the manager's own loopback addresses (`127.0.0.0/8`, `::1`), link-local and cloud metadata addresses. Private networks such as `10.0.0.0/8` or `192.168.0.0/16` need no entry — they are reachable by default. Leave it empty unless a webhook receiver runs on the manager's own loopback interface |
| `PULSIX_NOTIFY_NAT64_PREFIXES` | no | — | Comma-separated list of your own NAT64 translation prefixes. Set it only if you run NAT64 with a prefix of your own: an address inside one carries a hidden IPv4 address, and without being told which prefixes are yours Pulsix cannot see it — so a notification webhook aimed at such an address could reach something the refused-address rules exist to keep it away from. The standard `64:ff9b::/96` is always understood and needs no entry. Each prefix must be one of the lengths the standard defines an address layout for: `/32`, `/40`, `/48`, `/56`, `/64` or `/96`; anything else is refused at startup |
| `PULSIX_PROBE_DENY_CIDRS` | no | — (Docker Compose: the installation's own network, `PULSIX_NETWORK_SUBNET`) | Comma-separated networks that [checks from the Pulsix server](/pulsix/reference/checks/server-checks/#addresses-that-are-never-checked) (`icmp`, `tcp`, `http`, `tls`, `dns`, `snmp`) may not reach, on top of the addresses they never reach anyway: loopback, link-local, unspecified, multicast, broadcast and cloud metadata addresses. Private networks are allowed otherwise, because watching your own network is what these checks are for. **List the networks the Pulsix server itself runs in**, so an organization's check cannot reach its database or neighbours. A check aimed at a listed network shows *collection failed* with "target address not allowed". It applies to the Pulsix server's own probes only, not to agents probing as [vantage points](/pulsix/reference/checks/vantage-points/). An invalid entry stops the server at startup. Setting it replaces the Compose default, so include that network when you add your own |
| `PULSIX_PROBE_WRITE_METHODS` | no | off | `true` lets [web checks](/pulsix/reference/checks/http/#method-headers-and-body) send `POST`, `PUT`, `PATCH`, `DELETE` and a request body. Such a request is sent at every interval and can change things on the target, from the Pulsix server's network. **Before turning it on, list in `PULSIX_PROBE_DENY_CIDRS` every internal network members must not write to** — container engines, databases, admin interfaces, mail relays. Turned off again, stored checks of that kind show an error and send nothing. Every manager instance must have the same value |
| `PULSIX_PUSH` | no | on | `off`, `0` or `false` turns [browser notifications](/pulsix/user/account-and-security/#notifications) off for the whole installation — for example on a server without internet access, where they cannot be delivered. The column and the card then disappear for everyone |
| `PULSIX_PUSH_EXTRA_HOSTS` | no | — | Comma-separated host names of further push services browsers may use, beside the browsers' own push services (`fcm.googleapis.com`, `*.push.apple.com`, `updates.push.services.mozilla.com`, `*.notify.windows.com`), which are always allowed. Only port 443. Allow the server outgoing HTTPS to these hosts in your firewall |
| `PULSIX_MFA_OPTIONAL` | no | off | `1` or `true` makes the second factor optional, **for demo and test instances only; never set it on a production instance.** An account without a factor then signs in with its password alone; accounts with a factor still need it. Every page shows a notice and the manager logs a warning at every start. Every manager instance must have the same value. Any other value that is not a boolean stops the start. See [Optional second factor](/pulsix/admin/security/#optional-second-factor-demo-and-test-instances-only) |

### Status pages

[Status pages](/pulsix/user/status-pages/) are public: anyone with the address can open a
published page without an account.

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `PULSIX_STATUS_LISTEN` | no | off | Listen address (for example `:8446`) of a separate port that serves only the status pages. Everything else on that port answers "not found", and the main address then no longer serves the pages. It must differ from every other port of the installation |
| `PULSIX_STATUS_PUBLIC_URL` | no | `PULSIX_PUBLIC_URL` | The address the web interface shows for a page (`<address>/status/<page address>`). It must be https (plain http only for a loopback address, for testing); otherwise no address is shown |
| `PULSIX_STATUS_TLS_CERT`, `PULSIX_STATUS_TLS_KEY` | no | — | Paths of a certificate and its key. With them, the status port terminates TLS itself; without them, put a reverse proxy with TLS in front of it. A renewed certificate file is picked up without a restart |

Without `PULSIX_STATUS_LISTEN`, the main address serves the status pages under
`/status/<page address>`, so they work on a default installation. Set the separate port
when the web interface should stay internal: only that port then needs to be reachable
from the internet. Each visitor address can open about 120 pages a minute. Behind a
reverse proxy, list it in `PULSIX_TRUSTED_PROXIES` so the limit counts visitors, not the
proxy. With `PULSIX_STATUS_DOMAIN` set, the web interface's own address is never taken
for a page.

**E-mail subscriptions.** Visitors can subscribe to a page by e-mail once
[outgoing mail](/pulsix/admin/configuration/mail/) is set up; the switch in the page editor
stays unavailable until then, and also without a public status address. Behind a reverse
proxy, pass on the `Host` header exactly as the visitor's browser sent it. A visitor's form
can be submitted only at the status pages' public address or the web interface's address
(`PULSIX_STATUS_PUBLIC_URL`, `PULSIX_PUBLIC_URL`) and at a page's own host name; on any
other address, such as an internal host name, the form is blocked. Host-name pages need the
same header. Limits on subscribing are counted per manager instance.

**Custom domains.** Organizations can give a status page their own domain, verified by a
DNS TXT record. Visitors need a certificate for each such domain: put a reverse proxy in
front of the status pages that obtains certificates automatically (ACME), or give the
status port a certificate that covers the domain. Editors are told to point their domain
at the host of `PULSIX_STATUS_PUBLIC_URL` (or `PULSIX_PUBLIC_URL`), so set it to an address
visitors reach. The server needs outgoing DNS to check the records. With
`PULSIX_STATUS_LISTEN` set, the main address answers page addresses (`<page
address>.<status domain>` and verified custom domains) with "page not found" instead of the
web interface.

### Rollout links

[Rollout links](/pulsix/user/agents/#rolling-out-to-windows-and-mac-clients-with-a-link)
let staff connect their own computers without a Pulsix account. They need an https
address that the staff's computers can reach, and the agent port.

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `PULSIX_ROLLOUT_LISTEN` | no | off | Listen address (for example `:8445`) of a separate port that serves only the rollout pages, the installer download and the few calls connecting needs. Everything else on that port, such as sign-in, the API and the web interface, answers "not found" |
| `PULSIX_ROLLOUT_PUBLIC_URL` | no | `PULSIX_PUBLIC_URL` | The address rollout links are built with. It must be https (plain http is accepted only for a loopback address, for testing) |
| `PULSIX_ROLLOUT_TLS_CERT`, `PULSIX_ROLLOUT_TLS_KEY` | no | — | Paths of a certificate and its key. With them, the rollout port terminates TLS itself; without them, put a reverse proxy with TLS in front of it. A renewed certificate file is picked up without a restart |

Without `PULSIX_ROLLOUT_LISTEN`, the main address serves the rollout pages too, so
rollout works on a default installation. Set the separate port when the web interface
should stay internal: the rollout port then exposes nothing but the rollout pages. Both
listeners limit the number of requests per client address, and a link that is unknown,
expired or revoked always gets the same answer, so it reveals nothing about which
organization it belonged to.

For clients outside the office, open two ports to the internet: the **rollout port**
(or the main port, if you do not use a separate one) and the **agent port** (`8444`,
`PULSIX_GRPC_LISTEN`). Both are encrypted. The web interface needs no opening. If a
reverse proxy sits in front of the rollout port, do not log paths under `/rollout/l/`:
they contain the link's secret.

Mail settings are stored in the instance settings (set during first setup or under
*Settings → Instance → Outgoing mail*) rather than in environment variables, so they can be
changed without a restart.

`PULSIX_TRUSTED_PROXIES` also decides which address the public sign-in endpoints'
rate limits are counted by. List only the actual reverse proxies in front of
Pulsix, as narrowly as you can (a single address is better than a whole network).

It does **not** apply to worker and agent enrolment. Those arrive on the
manager's own secure port, which nothing rewrites on the way, so a forwarded
address there would be whatever the caller chose to claim — and the whole point
of an enrolment rate limit is that an unidentified caller cannot choose how much
of it to spend. Enrolment is counted strictly by the address the connection
comes from. Where several workers reach the manager through one shared gateway
they share that address's budget; a worker that runs into it waits and tries
again on its own, so a group of them starting together sorts itself out.

## Backup and restore commands

The `backup` and `restore` commands (`docker compose run --rm cli …`) read these when
a backup goes to or comes from a bucket (`--to s3://…`, `--from s3://…`). The backup
destination set in the web interface does not use them. See
[Backups and restore](/pulsix/admin/backups/#back-up-from-the-command-line).

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `PULSIX_BACKUP_S3_ACCESS_KEY` | yes, for a bucket | — | Access key of the storage |
| `PULSIX_BACKUP_S3_SECRET_KEY` | yes, for a bucket | — | Secret key of the storage |
| `PULSIX_BACKUP_S3_ENDPOINT` | no | AWS S3 | Endpoint of any other S3-compatible storage |
| `PULSIX_BACKUP_S3_REGION` | no | — | Region, if your storage asks for one |
| `PULSIX_BACKUP_S3_PATH_STYLE` | no | `false` | `true` addresses the bucket as `endpoint/bucket`, which most self-hosted storage needs |

## Worker

A worker's connection details are not something you choose freely — enrolling it
(see [Workers and zones](/pulsix/admin/configuration/workers-and-zones/)) prints the
values below for you to set.

| Variable | Required | Default | Purpose |
|---|---|---|---|
| `PULSIX_MANAGER_ADDR` | yes | — | `host:port` of the manager's worker endpoint |
| `PULSIX_ENROLL_TOKEN` | one of this or the three below | — | One-time token from the Workers page's "Add worker". Ignored once the worker already holds a valid certificate |
| `PULSIX_WORKER_CERT` | one of this set or the token | — | Path to this worker's certificate (from `worker add`); set together with the two below, never alone |
| `PULSIX_WORKER_KEY` | one of this set or the token | — | Path to this worker's private key (from `worker add`); set together with the two above, never alone |
| `PULSIX_CA_CERT` | one of this set or the token | — | Path to the manager's own certificate authority (from `worker add`); set together with the two above, never alone |
| `PULSIX_MANAGER_SERVER_NAME` | usually | derived from `PULSIX_MANAGER_ADDR` | The name to verify the manager's certificate against: the manager's `PULSIX_GRPC_SERVER_NAME` (`pulsix-manager` by default). Required whenever the host part of `PULSIX_MANAGER_ADDR` is anything else, which is the normal case |
| `PULSIX_WORKER_IDENTITY_DIR` | no | `<PULSIX_WORKER_DATA_DIR>/identity` | Where a token-enrolled worker stores and renews its certificate. Only used without `PULSIX_WORKER_CERT`/`KEY`/`CA_CERT` |
| `PULSIX_WORKER_DATA_DIR` | no | `/var/lib/pulsix-worker` | Repository cache and job workspaces. May only contain letters, digits and `. _ / + @ = -`; a worker with any other character in it does not start |
| `PULSIX_WORKER_ZONES` | no | the zone from enrollment | Leave unset. A worker only ever takes jobs of the zone it was enrolled for; naming any other zone makes the manager refuse its requests |
| `PULSIX_ANSIBLE_RUNNER_BIN` | no | `ansible-runner` | Path to the Ansible runner binary, if not on `PATH` |
| `PULSIX_ANSIBLE_BIN` | no | `ansible-playbook` | Path to the `ansible-playbook` binary, if not on `PATH` |
| `PULSIX_CLAIM_INTERVAL` | no | `3s` | How often an idle worker checks for a new job |
| `PULSIX_MAX_CONCURRENT` | no | `1` | Jobs run at once. Only one is supported today; a higher value runs one job at a time and the worker logs a warning |
| `PULSIX_WORKER_PLAY_UID` | no | unset (off) | Uid playbooks run under, separate from the worker's own; see [Security](/pulsix/admin/security/#playbook-uid-separation). The Compose stack sets it to `65533` for you, so a standard installation is separated; the worker image itself leaves it unset, so an upgrade never turns it on behind your back. Setting it to nothing (`PULSIX_WORKER_PLAY_UID=`) is the same as not setting it: playbooks run as the worker, exactly as they did before this variable existed. `0` and the worker's own uid are both refused — neither is a real separation Requirements from a repository (`ansible-galaxy`) are installed as this uid too; without it they install as the worker itself, not isolated, and the worker log warns for each install. |
| `PULSIX_WORKER_SETUID_HELPER` | no | `/usr/local/bin/pulsix-setuid-exec` | Path to the setuid-root helper that performs the drop to `PULSIX_WORKER_PLAY_UID`; only read when that variable is set. **Must be an absolute path** — a relative value is refused when the worker starts, so it never comes up per job |

The shipped worker image's helper only ever drops to uid `65533`: if you set
`PULSIX_WORKER_PLAY_UID` to any other value on that image, every playbook job
fails with the helper's own refusal, naming both numbers.

Setting `PULSIX_WORKER_PLAY_UID` requires the target account to already exist
wherever the worker runs — a custom worker image, a worker built from source,
or a bind-mounted data directory on a host the worker does not control the
accounts of. The account needs:

- its own setuid-root helper at `PULSIX_WORKER_SETUID_HELPER` (or at the
  default path), compiled for that uid — there is no helper that works for an
  arbitrary uid, since the uid it may become is fixed in at compile time;
- a passwd entry **with a home directory that exists**. OpenSSH (used for
  every non-`localhost` task too, since the separation applies to the whole
  run, not only `localhost`) refuses to start without a passwd entry for the
  uid it runs as, and Ansible builds its temporary directory from that
  entry's home rather than from `HOME` — without it every task fails as
  unreachable with "Failed to create temporary directory";
- the worker's own gid as its *primary* group, which is what lets the play
  read and write the run's files without any extra privilege; and
- an **absolute** `PULSIX_ANSIBLE_RUNNER_BIN` if `ansible-runner` is not on
  the worker's `PATH`. The helper starts the run with no path search of its
  own, so the worker has to resolve the binary first; it does that through
  `PATH`, and a job fails naming this variable when it cannot.

Provide all of these before setting the variable. If you run the worker outside
the Pulsix image and have not done this, leave `PULSIX_WORKER_PLAY_UID` unset;
playbooks then run as the worker, exactly as before this variable existed.

## Compose installation

These are read by `docker-compose.yml` itself and set in `.env`, in addition to the
variables above. The Compose file builds `PULSIX_DATABASE_URL` for you.

| Variable | Default | Purpose |
|---|---|---|
| `DB_PASSWORD` | — (required) | Password of the bundled database; generate it with `openssl rand -hex 32` |
| `PULSIX_VERSION` | `latest` | Image tag to run, without a leading `v` (`0.1.0`). `latest` is the newest final release; pin a release for anything but a test |
| `PULSIX_HOST_PORT` | `8080` | Port on the host the manager is published on |
| `PULSIX_GRPC_HOST_PORT` | `8444` | Port on the host the agent and worker endpoint is published on. Set `PULSIX_GRPC_PUBLIC_ADDR` too when you change it |
| `PULSIX_DOMAIN` | `pulsix.localhost` | Public hostname the bundled Traefik proxy routes to the manager (`proxy` profile only) |
| `TRAEFIK_ACME_EMAIL` | — | Contact address for the Let's Encrypt certificate of the bundled proxy (`proxy` profile only). Without it the proxy gets no certificate |
| `PULSIX_NETWORK_SUBNET` | `10.213.73.0/24` | Subnet of the installation's own network |
| `PULSIX_NETWORK_RANGE` | `10.213.73.0/25` | Range containers get their addresses from |
| `PULSIX_PROXY_ADDR` | `10.213.73.254` | Fixed address of the bundled proxy, inside the subnet but outside the range. `PULSIX_TRUSTED_PROXIES` defaults to it. Change the three network variables together, and only if the subnet collides with a network you use |
| `PULSIX_WORKER_ZONE` | `default` | Zone slug the bundled worker is enrolled for |
| `PULSIX_WORKER_ORG` | — | Organization slug, only needed when several organizations use that zone slug |
| `PULSIX_WORKER_NAME` | `worker-1` | Name the bundled worker is registered under |
| `PULSIX_WORKER_PLAY_UID` | `65533` | Uid the bundled worker runs playbooks under (see [Security](/pulsix/admin/security/#playbook-uid-separation)). Set it to nothing (`PULSIX_WORKER_PLAY_UID=` in your `.env`) to run playbooks as the worker instead |

The agent's own settings (`/etc/pulsix/agent.env`) are described in
[Agent configuration](/pulsix/reference/agent-configuration/).

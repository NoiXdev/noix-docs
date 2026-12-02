---
title: Testing
description: How the collection's container and host tests run, for contributors, including idempotence and verification checks.
sidebar:
  order: 11
---

This page is for contributors. Every role is tested end to end on a real target, not only linted. The end-to-end suites need Docker and run on your machine before you push, not in CI.

## What is tested

| Test | Roles | Target |
|---|---|---|
| `tests/run.sh` | `traefik`, `portainer`, `pulsix_manager`, `pulsix_worker`, `dns`, `dashy` | A throwaway Docker-in-Docker host (`docker:29-dind`) |
| `tests/pulsix_agent/run.sh` | `pulsix_agent` | A systemd Ubuntu container per release, with a stub agent and a stub manager. Only the scenario `release_match` uses the real Pulsix release: it downloads it to compare it with the role and needs network access |
| `tests/harbor/run.sh` | `traefik`, `harbor` | A throwaway Docker-in-Docker host (`docker:29-dind`) |
| `tests/cloudpanel/run.sh` | `base`, `docker`, `fail2ban`, `crowdsec`, `cloudpanel` | A systemd Ubuntu 24.04 container that runs CloudPanel's real installer (about 25 minutes) |
| `tests/anubis/run.sh` | `traefik`, `anubis` | A throwaway Docker-in-Docker host (`docker:29-dind`) with Traefik and whoami backends on unrelated `.test` domains, plus a second host for nginx mode |
| `tests/listmonk/run.sh` | `listmonk` | A throwaway Docker-in-Docker host (`docker:29-dind`) |
| `tests/paperless/run.sh` | `traefik`, `paperless` | A throwaway Docker-in-Docker host (`docker:29-dind`) per scenario, with Samba (about 4 GB of images, about 30 minutes) |
| `tests/tandoor/run.sh` | `traefik`, `tandoor` | A throwaway Docker-in-Docker host (`docker:29-dind`) per scenario, with Mailpit as the SMTP catcher and RustFS as the S3 service (about 2 GB of images) |
| `tests/n8n/run.sh` | `traefik`, `n8n` | A throwaway Docker-in-Docker host (`docker:29-dind`) per scenario (about 3 GB of images) |
| `tests/services/run.sh` | `nodejs`, `redis`, `mariadb`, `mysql`, `php`, `composer`, `nginx` | One fresh systemd Ubuntu container per role (`NOIXDEV_INFRA_SERVICES` selects the roles, `UBUNTU` the release; `tests/all.sh` runs it once per release in `SERVICES_UBUNTU`, default `24.04 26.04`). The `nginx` container runs Docker inside for the error pages and Anubis and uses a Pebble ACME server for Let's Encrypt |
| `tests/mailcow/run.sh` | `docker`, `mailcow` | A systemd Ubuntu 24.04 container with Docker inside, running real mailcow and a stub mailcow (needs network access and about 5 GB of images) |
| `tests/backrest/run.sh` | `docker`, `backrest` | A systemd Ubuntu container per release (`BACKREST_UBUNTU`, by default `24.04 26.04`) with Docker inside, running MinIO as the S3 target, PostgreSQL and a server that records the reports; it measures a real Backrest release (`tests/backrest/contract.md`) and covers install, configuration, failing apps, reports, restore, rebuild and secrets (`NOIXDEV_INFRA_BACKREST_TESTS` selects scenarios) |
| `tests/waf/run.sh` | `docker`, `traefik`, `anubis`, `waf`, `php`, `nginx` | A systemd Ubuntu container per release (`WAF_UBUNTU`, by default `24.04 26.04`) with Docker inside, running Traefik, Anubis, nginx with PHP and small backends that record what reaches them; attack payloads go only to the suite's own containers there, and no port is published on your machine. It covers the refusals, Traefik mode, the report and host mode (`NOIXDEV_INFRA_WAF_TESTS` selects scenarios) |
| `tests/varnish/run.sh` | `php`, `varnish`, `nginx`, `waf` | A systemd Ubuntu container per release (`VARNISH_UBUNTU`, by default `24.04 26.04`) with Varnish Software's packages (needs network access) and Docker inside for the error pages and the WAF. The cache scenarios put a small backend behind Varnish; the `nginx` and `waf` scenarios run `php`, `varnish`, `nginx` and `waf` on one host. It covers the refusals, the install and its key (a malformed key too), a config that does not compile, the cache rules of each profile, the microcache, stale pages, purges and bans per site, cached sites through nginx and through the WAF (WebSocket connections, the path around a stopped Varnish, the refusals of the nginx run), and an installed Varnish of Ubuntu or another series (scenario names as arguments select scenarios) |
| `tests/host/run.sh` | `base`, `docker`, `fail2ban`, `crowdsec`, `tailscale` | A systemd Ubuntu container, per release |
| `tests/watchtower/run.sh` | `docker`, `watchtower` | A systemd Ubuntu 24.04 container with Docker inside and a local registry that needs a login; it checks that only labelled containers are updated and that a new login is seen without a restart (`NOIXDEV_INFRA_WATCHTOWER_TESTS` selects `refusals`, `update`, `settings`) |
| `tests/teamspeak/run.sh` | `docker`, `teamspeak` | A systemd Ubuntu 24.04 container with Docker inside, one fresh host per scenario group, for TeamSpeak 3 and 6 (the previous and the default version). It covers the refusals, the install and its privilege key, new credentials and settings on a running server, an update with its snapshot, restore and failures, and the import of an existing server (`NOIXDEV_INFRA_TEAMSPEAK_TESTS` selects `refusals`, `install`, `reconfigure`, `update`, `import`) |
| `tests/system_update/run.sh` | `system_update` | A systemd Ubuntu container per release whose only package source is a local repository of small test packages. It covers the refusals, upgrades and autoremove, holds (also after a failed upgrade and a stopped run), locks, the reboot decision with stand-ins for the reboot, and check mode (`NOIXDEV_INFRA_SYSTEM_UPDATE_TESTS` selects `refusals`, `upgrade`, `hold`, `lock`, `reboot`, `check`) |

All follow the same sequence:

1. **Converge.** Apply the roles with the variables from `tests/vars.yml`.
2. **Idempotence.** Converge a second time. The run must report `changed=0 unreachable=0 failed=0`, or the test fails.
3. **Verify.** A verification playbook checks the result: files, services, configuration and behaviour.

The container test has more steps. A remote worker without a token must fail with the message `No enrollment token for: edge-1`, and must not start. Every role that runs on Docker must stop in its Docker check, before it changes anything, when the `docker` CLI, the daemon or the compose plugin is missing (`tests/docker_missing.yml`).

## Prerequisites

- Docker running on your machine (the tests start privileged containers).
- `ansible-core` and the collections `community.docker`, `community.general` and `ansible.posix`.
- `ansible-lint` for the lint step.

## Running the tests

Run every suite with `tests/all.sh` before you push:

```bash
ansible-lint                     # lint, configured in .ansible-lint (production profile)
shellcheck tests/**/*.sh         # the test scripts (bash with globstar)
tests/all.sh                     # every Docker suite, one after the other
tests/all.sh -j 4 --keep-going   # up to 4 entries at the same time
tests/all.sh mailcow listmonk    # only the named suites
tests/all.sh host-24.04          # or entries by label (<suite>-<release>: host-24.04, postal-26.04)
tests/all.sh --keep-going        # do not stop at the first failing suite
```

`tests/all.sh` knows the suites `e2e` (`tests/run.sh`), `host`, `services`, `harbor`, `listmonk`, `paperless`, `tandoor`, `n8n`, `anubis`, `mailcow`, `cloudpanel`, `pulsix_agent`, `backrest`, `vaultwarden`, `postal`, `waf`, `varnish`, `graylog`, `watchtower`, `teamspeak`, `crowdsec_traefik` and `system_update` (`tests/<suite>/run.sh`). The release suites `host`, `services`, `pulsix_agent`, `vaultwarden`, `postal`, `waf`, `varnish`, `graylog`, `crowdsec_traefik` and `system_update` run once per Ubuntu release, as the entries `<suite>-<release>` (by default `24.04` and `26.04`); `<SUITE>_UBUNTU` (`HOST_UBUNTU`, `POSTAL_UBUNTU`, `PULSIX_AGENT_UBUNTU`, ...) selects fewer. `backrest` stays one entry that runs both releases and compares them (`BACKREST_UBUNTU`). It accepts suite names and entry labels. It stops starting entries at the first one that fails unless you pass `--keep-going`, and ends with a summary of each entry's result and runtime. Each entry's output is written to `tests/output/all/<label>.log`. With `--summary FILE` it also writes a machine-readable summary, one line per entry (`<label> <pass|fail|skipped> <seconds>[ <note>...]`); `tests/attest.sh` uses it.

### Entries at the same time

`-j N` runs up to N entries at the same time (1 to 999, default 1). The suites keep their containers, ports and output directories apart, so any entry can run beside any other; the limit is the Docker VM. An entry starts only while the memory its suite needs (`ram_gb` in `tests/all.sh`, 1 GB when not listed) fits in `ram_budget` (16 GB) beside the running ones, and the long suites (`long_first`) start first. With more than one job the terminal shows a line when an entry starts and when it ends; the output is in the logs. Ctrl-C or a TERM stops the running suites and everything they started, lets their cleanup run, and writes no summary; a second Ctrl-C ends them at once.

### A retry for network errors

An entry that fails and whose log names a network error upstream (a package mirror's or an image registry's 5xx, a DNS failure or a timeout on the way to a host on the internet; the tests' own hosts never count) runs once more from scratch. Only the second run counts, the first log stays as `tests/output/all/<label>.try1.log`, and the entry gets the note "retried after a network error", which the signed test run and the release check show. A second failure is final, so a real failure stays red.

Harbor before v2.16 publishes amd64 images only. The harbor suite's test host runs natively; on a machine that is not amd64, such as an arm64 Mac, the Harbor images inside it run as `linux/amd64` under emulation (the suite's inventory sets the platform), which is slow. The suite checks first that the test host can run `linux/amd64` images and stops with a hint if not; `tests/attest.sh` refuses to start in that case. With Docker Desktop on Apple silicon, install Rosetta 2 (`softwareupdate --install-rosetta`), keep its Rosetta emulation turned on and restart Docker Desktop; on Linux, register QEMU for amd64 (for example with `tonistiigi/binfmt`).

You can still run one suite on its own:

```bash
tests/run.sh                     # container roles, Docker-in-Docker
UBUNTU=24.04 tests/pulsix_agent/run.sh   # pulsix_agent role, stub agent and manager; without UBUNTU both releases
tests/harbor/run.sh              # harbor role, Docker-in-Docker
tests/anubis/run.sh              # anubis role, Docker-in-Docker
tests/listmonk/run.sh            # listmonk role, Docker-in-Docker
tests/paperless/run.sh           # paperless role, Docker-in-Docker, about 4 GB of images
tests/tandoor/run.sh             # tandoor role, Docker-in-Docker, about 2 GB of images
tests/n8n/run.sh                 # n8n role, Docker-in-Docker, about 3 GB of images
NOIXDEV_INFRA_SERVICES=nginx UBUNTU=24.04 tests/services/run.sh   # nginx role, systemd container with Docker inside
tests/mailcow/run.sh             # mailcow role, real and stub mailcow, needs network and about 5 GB of images
tests/cloudpanel/run.sh          # cloudpanel role, real installer, about 25 minutes
tests/backrest/run.sh            # backrest role, systemd container with Docker inside, per Ubuntu release
tests/waf/run.sh                 # waf role with Traefik and nginx, systemd container with Docker inside, per Ubuntu release
tests/varnish/run.sh             # varnish role with php, nginx and waf, systemd container with Docker inside, per Ubuntu release
UBUNTU=24.04 tests/host/run.sh   # host roles on Ubuntu 24.04
UBUNTU=26.04 tests/host/run.sh   # host roles on Ubuntu 26.04
```

The tests link the checkout into `tests/output/ansible_collections/noixdev/infra` and put that directory first on `ANSIBLE_COLLECTIONS_PATH`, so they run the code in your working tree rather than an installed copy.

Without `UBUNTU`, the host test uses 26.04.

### A local cache for packages and images

Before the first entry, `tests/all.sh` starts a small cache next to the test hosts (`tests/cache.sh up`), and every test host uses it:

- **Ubuntu packages** that apt fetches over http come from a local apt-cacher-ng.
- **Docker Hub images** come through a local pull-through registry, so a full run pulls each image version once and stays clear of Docker Hub's pull limits.
- **Name lookups** go through a resolver that logs every query.

The caches live in Docker volumes and outlive the run. https sources (Docker CE, sury, nginx.org, NodeSource, MySQL) and registries other than Docker Hub go direct.

After the run, `tests/all.sh` writes a report to `tests/output/cache-report-<time>.txt` and prints its first lines. It lists the names the hosts reached directly, with counts, and the caches' hits, rate limits and server errors. The report is a lower bound: a resolver that a role brings itself, such as the dns role's, is not seen. The report never fails a run.

```bash
tests/cache.sh status
```

```bash
tests/cache.sh report
```

`tests/cache.sh down` stops the cache and keeps its volumes. `NOIXDEV_INFRA_TEST_CACHE=0` runs everything without it.

To pull from Docker Hub as a user, put `REGISTRY_PROXY_USERNAME` and `REGISTRY_PROXY_PASSWORD` in `~/.config/noixdev-infra/test-cache-hub.env` (mode `0600`); never put them in the repository.

## Options

| Variable | Effect |
|---|---|
| `KEEP=1` | Do not remove the test container when the script ends, so you can inspect it. |
| `NOIXDEV_INFRA_TEST_HOST` | Name of the test container. |
| `NOIXDEV_INFRA_HARBOR_TEST_HOST` | Name of the test container of `tests/harbor/run.sh`. |
| `NOIXDEV_INFRA_LISTMONK_TEST_HOST` | Name of the test container of `tests/listmonk/run.sh`. |
| `NOIXDEV_INFRA_MAILCOW_TEST_HOST` | Name of the test container of `tests/mailcow/run.sh`. |
| `NOIXDEV_INFRA_MAILCOW_DOCKER_VOLUME` | Name of a volume for the mailcow test host's Docker data (two volumes with `-docker` and `-containerd` appended), so images survive between runs of `tests/mailcow/run.sh`. |
| `STUB_ONLY` | With `1`, `tests/mailcow/run.sh` runs only the stub mailcow scenarios. |
| `ANUBIS_REAL_ONLY` | With `1`, `tests/mailcow/run.sh` runs only the Anubis scenarios of the real mailcow (after the install) and the takeover, which runs with Anubis. |
| `NOIXDEV_INFRA_ANUBIS_TEST_HOST` | Name of the test container of `tests/anubis/run.sh`. |
| `NOIXDEV_INFRA_CLOUDPANEL_TEST_HOST` | Name of the test container of `tests/cloudpanel/run.sh`. |
| `NOIXDEV_INFRA_PAPERLESS_TEST_HOST` | Name of the test container of `tests/paperless/run.sh`. |
| `NOIXDEV_INFRA_PAPERLESS_TEST_OUT` | Directory of the logs and image tarballs of `tests/paperless/run.sh` (default `tests/output/paperless`); with another host name it lets two runs go side by side. |
| `NOIXDEV_INFRA_PAPERLESS_TESTS` | Scenarios `tests/paperless/run.sh` runs (default all: `settings install import update failed_update missing_data mountpoint`; `import` needs `install` in the same run). |
| `NOIXDEV_INFRA_TANDOOR_TEST_HOST` | Name of the test container of `tests/tandoor/run.sh`. |
| `NOIXDEV_INFRA_TANDOOR_TEST_OUT` | Directory of the logs and image tarballs of `tests/tandoor/run.sh` (default `tests/output/tandoor`); with another host name it lets two runs go side by side. |
| `NOIXDEV_INFRA_TANDOOR_TESTS` | Scenarios `tests/tandoor/run.sh` runs (default all: `settings install router s3 update failed_update missing_data mountpoint`). |
| `NOIXDEV_INFRA_N8N_TEST_HOST` | Name of the test container of `tests/n8n/run.sh`. |
| `NOIXDEV_INFRA_N8N_TEST_OUT` | Directory of the logs and image tarballs of `tests/n8n/run.sh` (default `tests/output/n8n`). |
| `NOIXDEV_INFRA_N8N_TESTS` | Scenarios `tests/n8n/run.sh` runs (default all: `refusals install router queue update queue_update failed_update missing_data mountpoint`). |
| `UBUNTU` | Ubuntu release of the host, services and pulsix_agent tests (`24.04` or `26.04`). |
| `PULSIX_AGENT_UBUNTU`, `VAULTWARDEN_UBUNTU`, `POSTAL_UBUNTU`, `WAF_UBUNTU`, `VARNISH_UBUNTU`, `GRAYLOG_UBUNTU` | Ubuntu releases `tests/all.sh` runs that suite on (default `24.04 26.04`); a suite run on its own loops over them. |
| `CROWDSEC_TRAEFIK_UBUNTU`, `SYSTEM_UPDATE_UBUNTU` | Ubuntu releases `tests/all.sh` runs that suite on (default `24.04 26.04`); a suite run on its own takes one release (default `24.04`). |
| `SERVICES_UBUNTU` | Ubuntu releases `tests/all.sh` runs the services test on (default `24.04 26.04`). |
| `NOIXDEV_INFRA_SERVICES` | Roles `tests/services/run.sh` tests (default all). |
| `HOST_UBUNTU` | Ubuntu releases `tests/all.sh` runs the host test on (default `24.04 26.04`). |

Logs of the idempotence run are written to `tests/output/`.

## Writing a suite

Every suite sources `tests/lib/suite.sh`, links the collection with `noix_link_collection`, calls `noix_exit_guard` near the top, and calls `noix_done` at its end and before any intended `exit 0`. The guard is needed because bash 3.2 on macOS exits 0 on a `set -u` error under an EXIT trap, which would make a broken run look green; without `noix_done` the guard turns such an exit into a failure.

## The host container

`tests/host/Dockerfile` builds an Ubuntu image with systemd, D-Bus, OpenSSH, Python and `iproute2`. The container runs privileged with its own cgroup namespace, so services such as sshd, fail2ban and CrowdSec start as they would on a real server. The script waits until systemd reports `running` or `degraded` before it connects.

Three loop devices from sparse image files stand in for block volumes, for `base_mounts`: two are formatted and mounted by the converge, a `--check` run of the same entries must report no change, and the third device is used for the cases that must fail (wrong filesystem, partition table, data without a filesystem, fstab entry by path, link, `UUID=` or `LABEL=`, mount elsewhere, mountpoint not empty, a file or behind a symlink, repeated entries). Each of those runs must fail with its message and leave fstab, the mounts and `/srv` unchanged. Loop devices belong to the Docker host's kernel, not to the container, so the script detaches them when it ends, also after a failure. It needs three free loop devices; Docker Desktop has eight.

## The Anubis tests

`tests/anubis/run.sh` runs the `anubis` role on a Docker-in-Docker host next to Traefik from the `traefik` role, with whoami backends on unrelated `.test` domains. A small browser stand-in (`tests/anubis/solve.py`) solves the proof of work and keeps cookies per host, like a browser. The suite is plain HTTP, so it works without certificates. It checks:

- the refusals before any change, and a first install whose settings never get healthy (no Traefik objects are written);
- the entrypoint mode and the per-router mode: a challenge, solved once, then passing on two unrelated domains; a policy `ALLOW` rule; Anubis's own assets;
- a `basicAuth` router's 401 replaced by the challenge page (without `WWW-Authenticate`) behind `anubis@file` on the entrypoint and on the router, also on an `ALLOW`ed path, and kept with its header on a router without Anubis;
- client-sent forwarding headers and path tricks that must not get past the check, and the `pass-challenge` redirect domains;
- `curl` passing and an empty User-Agent denied;
- the signing key and cookies across a container recreate and a given key;
- a stopped Anubis (protected routers answer 500, the next converge brings it back) and a broken policy that must leave the running Anubis serving;
- nginx mode on a second host: its own internal network and an extra one, the role's Traefik file removed and a foreign one kept.

The mailcow suite has its own Anubis scenarios (the `anubis` role in nginx mode, then `mailcow` with `mailcow_anubis_url`, on real mailcow): the refusals (no network, a bad URL, 401 among the error pages, a reverse proxy, a foreign compose override), browsers challenged on `/`, `/SOGo`, `/rc` and `/domainadmin` over IPv4 and IPv6, mail clients, the API and ACME passing with a browser's User-Agent, the admin restriction first, a stopped Anubis (500 everywhere), switching it off, and the takeover with Anubis through `update.sh`. `ANUBIS_REAL_ONLY=1 tests/mailcow/run.sh` runs only those, which saves the long stub scenarios while you work on them.

## The CloudPanel test

`tests/cloudpanel/run.sh` runs CloudPanel's real installer in a systemd Ubuntu 24.04 container, so a run takes about 25 minutes. It first runs a unit test of the role's vhost script on the controller (`tests/cloudpanel/vhosts_unit.py`: a failing commit, a vhost file that cannot be restored). Beyond converge, idempotence and verify it creates sites with `clpctl`, edits their vhosts through CloudPanel's real vhost editor, and checks the error pages, the opt-out of a site, the rollback of a vhost nginx rejects together with the health check that still runs after it, an nginx configuration that is broken before the run, the refusal of an upgrade that would remove or downgrade packages, the maintenance switch, fail2ban and CrowdSec next to CloudPanel's nginx (CrowdSec installed while nginx already holds port 8080, its Local API on 8081), a restart of Docker by the `docker` role and a real reboot with the compose projects started again afterwards, and a required reboot that `cloudpanel_reboot: false` only reports.

## CI

The GitHub Actions workflow `ci.yml` runs only the cheap checks, on pushes to `main` and on pull requests: `ansible-lint`, `shellcheck` over the test scripts, the release check's scripts (`.github/scripts`) and the stubs' shell scripts, and the self-test of the signed test run (`tests/attest/selftest.sh`, no Docker). The Docker suites do not run in CI; run them locally with `tests/all.sh`. A release needs a signed test run, see below. The selftest also runs `check-map` on the attestation's map (see below).

## Signed test run

Because the Docker suites run only on a maintainer's machine, a release has to prove that all of them passed on the released code. `tests/attest.sh` runs the entries that need running (`tests/all.sh --keep-going -j`, four at the same time unless `ATTEST_JOBS` says otherwise), carries the others from an earlier signed run, and publishes a signed result for the commit.

### Run or carry

The entries are those of `tests/all.sh`: each suite, with each release suite once per Ubuntu release (`host-24.04`, `postal-26.04`). For each entry, `tests/attest.sh` either runs it or carries it from the newest valid signed run of an ancestor commit that ran it. An entry runs when any of these holds:

- a file of its suite changed since that run;
- that run was red (HEAD's own red run counts too);
- that run is older than 28 days;
- a shared path changed;
- a changed file is in no section of the map.

A change of `galaxy.yml` in its single `version:` line only, as a release's version bump makes, is no change; any other change of `galaxy.yml` is a shared path. The release check applies the same rule.

```bash
tests/attest.sh --plan           # one line per entry; runs and signs nothing
tests/attest.sh                  # run what needs running, carry the rest, sign
tests/attest.sh --all            # run every entry, carry nothing
ATTEST_JOBS=6 tests/attest.sh    # entries at the same time (default 4)
```

`--plan` runs and signs nothing, but it still replaces your local `refs/notes/tests` with origin's first, so the plan sees what the release check will see. A note that exists only locally (for example from a run whose push was refused) is dropped.

`--plan` prints `run <reason>` or `carry from <sha7> (<N> days)` per entry. A commit that changes only ignored files, such as `CHANGELOG.md`, is attested without running anything and without Docker.

### The map

`tests/suites.conf` says which files each suite depends on. It has the sections `[ignore]`, `[shared]` and `[suite <name>]`. A changed file is matched in this order: ignore (it touches no suite), shared (every suite), the suites (each one that lists it), and a file that matches nothing means all suites. Ignore patterns match segment by segment, and `check-map` allows only narrow ignore patterns. `tests/suites.conf`, `tests/all.sh`, `tests/attest.sh`, `tests/attest/`, `tests/lib/` and `.github/scripts/` always mean all suites, whatever the map says, with one exception for the first two. A change of `tests/suites.conf` reruns only the suites whose sections changed, unless `[ignore]` or `[shared]` changed or a section is gone. A change of `tests/all.sh` that only adds suites at the end of `all_suites` or changes suites' `<suite>_releases`, `release_vars`, `long_first` or `ram_gb` items reruns only those suites; comments never count, and any other change reruns every entry. So adding a suite runs only the new suite, as long as its own variables follow the known names: `NOIXDEV_INFRA_<SUITE>_TESTS` and `<SUITE>_UBUNTU` (refused while attesting) and `NOIXDEV_INFRA_<SUITE>_TEST_HOST` or `_TEST_OUT` (harmless).

A suite section lists its test files, every role its playbooks converge (with the roles those pull in) and the fixtures it reads. A new suite or role needs a map entry. Check the map with:

```bash
python3 -I .github/scripts/attest_carry.py check-map --repo . --commit HEAD
```

It checks that every suite has a section, every role is in some suite, and each suite lists every role that its roles and test files reference as `noixdev.infra.X`. The selftest in CI runs it, and `tests/attest.sh` runs it before it starts.

### What it publishes

- A git note on the commit, under `refs/notes/tests`, pushed to GitHub. It holds the payload, one line of JSON in base64, and an SSH signature over it (`ssh-keygen -Y sign`, namespace `noixdev-infra-tests`). The payload lists the commit and its tree, the signer, each entry that ran with its result, runtime and notes, each carried entry with the commit it was carried from, the numbers of passed, failed and carried entries (the release suites count once per Ubuntu release), the machine's architecture and operating system, the Docker version and the start and end time. It contains no host names, user names or paths.
- A commit status `tests/local` on GitHub, success or failure. It reads "<ran> ran, <passed> passed, <failed> failed, <carried> carried (...)", with the runtime and the machine's architecture.

On Apple silicon the `services` entries run mysql through a `systemctl` shim, because the amd64 emulation has no working `mysql.service`. Their entry carries the note "mysql via systemctl shim", which the status and the release check's OK line show. A real amd64 mysql run stays a manual step before a release.

A failed run is published too (the script then exits with 1), so the commit shows the red result.

### How to run it

```bash
git push                         # the commit has to be on GitHub first
tests/attest.sh                  # run or carry each entry, then sign and publish
```

Before any suite starts, the script checks that no variable that narrows or changes what the suites run is set (such as `UBUNTU`, every `<SUITE>_UBUNTU`, `KEEP`, `STUB_ONLY`, `NOIXDEV_INFRA_SERVICES`, the `NOIXDEV_INFRA_<SUITE>_TESTS` scenario selectors, `NOIXDEV_INFRA_MAILCOW_DOCKER_VOLUME` or `NOIXDEV_INFRA_TEST_HOST`, which three suites share), that the working tree is clean (untracked files included), that the commit is on a branch of the GitHub repository, that Docker, `python3`, `ssh-keygen` and the GitHub CLI `gh` are available and `gh` is logged in, and that a signing key is there. It refuses to publish when the commit moved or the working tree is not clean at the end of the run (it compares the end state only). Before it pushes the note it starts from the notes on GitHub, so a note that exists only on your machine is never pushed.

| Variable | Effect |
|---|---|
| `TESTS_SIGNING_KEY` | SSH key to sign with. Without it: `git config user.signingkey`, else `~/.ssh/id_ed25519.pub`. A `.pub` file signs through the SSH agent. |
| `TESTS_SIGNER` | Signer identity. Without it: `git config user.email`. |
| `ATTEST_JOBS` | Entries that run at the same time (default `4`), within the memory budget of `tests/all.sh`. It does not change what runs. |

The signer and its public key have to be listed in `.github/tests-allowed-signers` (ssh-keygen's allowed signers format, namespace `noixdev-infra-tests`); otherwise the script warns and the release check refuses the result.

### How a release is checked

Pushing a version tag starts the workflow `release-gate.yml` (check "tests attestation"). It flags a tag without a green signed test run; it cannot stop the tag, so run the check yourself before you tag (below). It runs `.github/scripts/verify-tests-attestation.sh` on the tagged commit, which:

- takes the note of the tagged commit or, when it has none, of its parent, but only if nothing but `CHANGELOG.md` and the single `version:` line of `galaxy.yml` differ between the two (so you can attest before the version bump);
- verifies the signature against `.github/tests-allowed-signers` as of the tagged commit (schema 1 and schema 2 notes are accepted);
- requires that the note belongs to the tested commit, that it comes from a real run on Docker, that nothing failed and that every entry of `tests/all.sh` at that commit passed, ran or carried (each release suite once for each of its default Ubuntu releases), so a suite added later cannot be skipped by an older result;
- re-verifies every carried entry against the signature of its source note, using the release commit's allowed-signers file: the source is an ancestor, the entry ran and passed there, no newer valid run ran it, no relevant file changed since, and the source is at most 30 days old when the check runs;
- requires every entry, the ones that ran included, to be at most 30 days old when the check runs;
- runs `check-map` at the tested commit when anything is carried.

The age is measured at check time, so a release check can fail days after a good run. That is why `tests/attest.sh` carries an entry only while its source is younger than 28 days.

To release, attest the last commit before the version bump (after a real amd64 mysql test by hand when the run would use the `systemctl` shim), then bump `version` in `galaxy.yml` and the changelog in a commit that changes nothing else. The bump commit needs no signed run of its own: the release check takes its parent's, and later runs carry their entries across the bump.

Maintainers cut releases with the `release` workflow, started by hand from the Actions tab. It runs this same check on the commit and on the bump commit before it creates the tag, so the tag it creates does not need `release-gate.yml` to run. The steps by hand are in `CONTRIBUTING.md` of the collection repository.

Run the same check yourself before you tag:

```bash
git fetch origin '+refs/notes/tests:refs/notes/tests'
.github/scripts/verify-tests-attestation.sh HEAD
```

## Adding a role or a variable

- Declare every variable in `meta/argument_specs.yml` and give it a default in `defaults/main.yml`.
- Add the role to the converge playbook and a check for its result to the verify playbook.
- Make sure a second converge changes nothing.
- Put no private values, such as real host names, addresses or tokens, in the collection or its tests. Use documentation ranges (RFC 5737, RFC 3849) and `example.com`.

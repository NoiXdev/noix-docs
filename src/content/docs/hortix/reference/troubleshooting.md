---
title: Troubleshooting
description: Find the messages and symptoms you are most likely to meet, what causes them and what to do.
sidebar:
  order: 6
---

Where Hortix prints a message, the message is quoted here. The first place to look is the container log of the hub or agent (`docker compose logs hortix`), then the **Label problems** and step list of the job and the run in the web interface.

## Start-up

**`hub.secret_key (HORTIX_SECRET_KEY) is required`.** The hub has no master key. Set `HORTIX_SECRET_KEY` to 64 hexadecimal characters, for example `openssl rand -hex 32`.

**`HORTIX_SECRET_KEY must be 64 hex characters`.** The value has the wrong length or contains other characters. Check that nothing was added, such as quotes or a trailing space.

**`wrong HORTIX_SECRET_KEY or corrupted value`.** The key differs from the one the data volume was created with. Use the original key. Without it the hub cannot open what it has stored. See [Security](/hortix/guide/security/).

**`hub.grpc_public_addr is required`.** `hortix hub` needs the address agents dial, such as `hub.example.com:8443`. Set `hub.grpc_public_addr` or `HORTIX_HUB_GRPC_PUBLIC_ADDR`.

**`load config:` followed by lines.** The config file is invalid. Each line names the key and the problem. Run `hortix config validate <file>` to see them without starting the hub. Common causes:

- `secrets must come from ${VAR} or <field>_file`: a literal secret in the file.
- `environment variable X is not set`: a `${X}` that is unset or empty in the container.
- `unknown key`: a typo, or a key from another section.
- `timezone prefixes are not supported; set agent.timezone`: a `TZ=` in a cron schedule.

**`agent is not enrolled: set HORTIX_ENROLL_TOKEN`.** The agent has no identity yet and no token. Create a token on the hub and start the agent with it. See [Hosts and agents](/hortix/guide/hosts-and-agents/).

**`invalid agent.hub_url`.** The address must be `host:port`, a bare host, or an `https://` or `grpcs://` URL without a path.

**The web interface loads but sign-in does not stick.** `hub.public_url` is an `https` address, so the session cookie is `Secure`, and you opened the interface over plain `http` or at another address. Open it at the public URL, or leave `public_url` unset for plain HTTP.

## Labels and jobs

**A job does not appear.** The container has no `hortix.job` label, the job name is not valid, or the agent has not scanned yet (it scans once a minute). `hortix discover` on the host prints what Hortix sees. A container with an invalid job name is listed on the host's page.

**`Docker Swarm is not supported in this version`.** The host runs in Swarm mode. Discovery stops. Hortix cannot back up this host.

**Label problems on the job page.** Each line names the container, the label and the reason. See the [Label reference](/hortix/reference/labels/). A job with problems is backed up without retention until they are gone.

**A database dump fails.** The database container must be running, and the dump tools must be in its image. Check that the login can read every database: see [database logins](/hortix/guide/labels/#database-logins). A credential named by a label also has to be released to the host and job in the web interface.

## Schedules and runs

**A schedule fires at the wrong hour.** Schedules run in the agent's time zone, which is UTC by default. Set `agent.timezone` or `HORTIX_AGENT_TIMEZONE`.

**`job <job> is busy`.** A backup or a restore of that job is running. Wait and try again. A scheduled backup that meets a running restore is recorded as skipped.

**A run is `missed`.** No run of the schedule started within `hub.missed_grace` of its slot. Look at whether the host was offline or the agent was stopped. See [Monitoring](/hortix/guide/monitoring/).

**A host shows offline.** The hub has not seen it for 5 minutes. The agent keeps its schedule and delivers its results when it reconnects. Check the agent's log and that it can reach `hub_url`.

**An upload to a target fails.** The run step names the target. For S3, check the endpoint (`host:port` without `https://`), the region, the bucket and that the key may list, read, write and delete. For SFTP, a host key mismatch fails the run with the expected and the received fingerprint and uploads nothing. See [Storage targets](/hortix/guide/storage-targets/).

## Restore

**`helper image <image> not found locally; pull it or set HORTIX_HELPER_IMAGE`.** A restore starts a helper container from the Hortix image. Pull that image on the host, or set `HORTIX_HELPER_IMAGE` or `agent.helper_image`.

**`the host changed since the plan; plan again; nothing was changed`.** The containers of the job changed after you planned. Plan again.

**`archive belongs to job "a", not "b"; pass --from-job a ...`.** The command-line restore is protected against restoring into the wrong job. Pass `--from-job` with the archive's job name.

**`N archive entries have no matching container`.** The command-line restore found entries with no container on this host. Restore them elsewhere, or pass `--skip-unmapped`. The web interface skips them and lists them in the plan.

**`the job is running` when you start a restore.** A backup of the job is running, or an earlier run is stuck as running after an agent crash. Wait, or use **Run now** to get a newer run. See [Known limitations](/hortix/reference/known-limitations/#restore).

**`no identity matched any of the recipients`.** From `age`: the key is not one of the archive's recipients. Use the hub private key you saved, or a key you added to `encryption.recipients` before the archive was made.

**A restore ended with containers stopped.** A restore that did not finish says so on its page. Check the host and start the containers. See [Restore](/hortix/guide/restore/).

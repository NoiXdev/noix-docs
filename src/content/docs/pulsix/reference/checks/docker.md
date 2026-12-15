---
title: Docker check
description: The Docker check reports the state, health, restarts and exit code of the containers on a host, and optionally their resource usage.
sidebar:
  label: Docker
  order: 30
---

The Docker check reports the state of the containers on a host, so a rule can raise an
alert when one stops, keeps restarting or turns unhealthy. With **resources** on, it also
measures what each container uses. Its plugin is `docker`, and it runs on the host's own
agent, which reads the local container engine. It is **not** set up for new
organizations, because most hosts do not run Docker. In the check form's plugin picker
it is called *Docker containers*.

## When to use it

- To be told when a container has exited, is stuck in a restart loop or fails its own
  health check.
- To watch a container's processor, memory, network and disk use (**resources**).
- To count the running containers on a host.

The check only reads: Pulsix never starts, stops or restarts a container. It reads only
the engine on its own host, never a remote engine and never the `DOCKER_HOST` variable;
to watch another machine's containers, install an agent there.

## Platforms

| System | Engine | Default socket |
|---|---|---|
| Linux | Docker Engine | `/var/run/docker.sock` |
| macOS | Docker Desktop | `/var/run/docker.sock`, but see [Docker Desktop on macOS](#docker-desktop-on-macos) |
| Windows | Docker Desktop, or Docker Engine on Windows Server | the named pipe `npipe:////./pipe/docker_engine` |

- Podman's Docker-compatible socket should also work, though that has not been tested;
  point **socket** at it (for rootful Podman usually `/run/podman/podman.sock`).
- The agent runs as root on Linux and macOS and as SYSTEM on Windows, which reaches the
  default socket or pipe without further setup.
- On Windows, an absolute path in **socket** is opened as a Unix socket, for an engine
  exposed that way. A named pipe on Linux or macOS cannot be opened and shows
  *collection failed*.
- Windows containers report memory as their private working set and have no
  `docker.memory_percent`. Their processor use counts 100 per core, as on Linux (see
  [Resource usage](#resource-usage)).

## Configuration

The fields every check has (key, interval from 10 seconds to 24 hours, binding,
enabled) are described in [How checks work](/pulsix/reference/checks/how-checks-work/#check-definitions).

### Parameters

| Parameter | Field in the check form | Type | Default | Allowed values |
|---|---|---|---|---|
| `selection` | Containers | choice | `all` | `all` (*All containers*) or `labeled` (*Only labeled containers*) |
| `label` | Label | text | `pulsix.monitor=true` | A label key of 1 to 255 characters made of letters, digits and `.`, `_`, `/` and `-`, optionally followed by `=` and a value of at most 255 bytes without control characters |
| `socket` | Docker socket | text | Linux and macOS `/var/run/docker.sock`; Windows `npipe:////./pipe/docker_engine` | An absolute path, or `npipe:////./pipe/` followed by a pipe name; at most 255 bytes, no control characters |
| `resources` | Measure resource usage | on/off | off | on or off |

Every parameter is optional. An empty field means the default.

#### Which containers are watched

How **label** is used depends on **selection**:

- **All containers** watches every container the engine knows, running or not — a
  container that has exited is exactly what this check is for. A container whose label
  with the label's key (by default `pulsix.monitor`) is set to `false`, in any
  capitalization, is left out. Only the key counts here, so the value part of **label**
  is ignored.
- **Only labeled containers** watches the containers that match the whole label: with
  `key=value` the value must be exactly that; with a bare `key` any value matches.

In a Compose file, a container opts out of *All containers* like this:

```yaml
services:
  scratch:
    image: example/scratch
    labels:
      pulsix.monitor: "false"
```

and opts in to *Only labeled containers* with `pulsix.monitor: "true"`.

Each watched container is one item, named as Docker names it, without the leading
slash. A container the engine lists without a name is reported by the first 12
characters of its ID.

### In the web interface

Under **Checks → New check**, bind the check to the hosts or [monitoring
group](/pulsix/user/monitoring/#monitoring-groups) that run Docker:

- **Plugin:** *Docker containers*
- **Key:** `docker`
- **Containers:** *All containers*
- **Label:** empty (means `pulsix.monitor=true`)
- **Docker socket:** empty
- **Measure resource usage:** on, if you want the usage readings

### In agent.yaml

```yaml
checks:
  local-docker:
    plugin: docker
    interval_seconds: 60
    params:
      selection: labeled
      label: pulsix.monitor=true
      resources: true
```

The rules for checks on the host are in [Agent
configuration](/pulsix/reference/agent-configuration/#checks-defined-on-the-host).

## Readings

| Reading | Item | Unit / kind | Meaning |
|---|---|---|---|
| `docker.state` | each container | word: `created`, `running`, `paused`, `restarting`, `removing`, `exited` or `dead` | The container's state |
| `docker.health` | each container | word: `healthy`, `unhealthy`, `starting`, or `none` | The result of the container's own health check; `none` when it has none |
| `docker.restart_count` | each container | count | How many times the engine has restarted the container |
| `docker.exit_code` | each container | number | The container's last exit code, reported whatever its state. It is `0` while the container runs; a container that is restarting still carries the code it stopped with |
| `docker.containers_running` | the host | count | How many of the watched containers are running |
| `docker.containers_total` | the host | count | How many containers are watched |
| `docker.containers_unreported` | the host | count | How many containers were left out because their names are refused (see [Errors](#errors)); 0 when none |
| `docker.cpu_percent` | each container | % | Processor use; 100 is one full core. Only with **resources** |
| `docker.memory_bytes` | each container | bytes | Memory in use, without the file cache. Only with **resources** |
| `docker.memory_percent` | each container | % | `docker.memory_bytes` against the container's memory limit. Only with **resources** |
| `docker.net_rx_bytes_per_s` | each container | bytes/s | Bytes received per second. Only with **resources** |
| `docker.net_tx_bytes_per_s` | each container | bytes/s | Bytes sent per second. Only with **resources** |
| `docker.block_read_bytes_per_s` | each container | bytes/s | Bytes read from disk per second. Only with **resources** |
| `docker.block_write_bytes_per_s` | each container | bytes/s | Bytes written to disk per second. Only with **resources** |
| `docker.containers_unsampled` | the host | count | How many containers carry no usage readings this round because of the limit of 100. Only with **resources** |

- `docker.state` and `docker.health` are words and have no graph. Every other reading is
  a number.
- Because `docker.exit_code` is reported in every state, a rule on it alone also matches
  a container caught in the middle of a restart, which still carries its crash code. To
  catch a container that has stopped with an error, combine it with the state:
  `docker.state == "exited" and docker.exit_code != 0`.
- A container removed while the check runs is skipped for that round, not reported as an
  error. A container that is gone stays listed, with its last readings marked *stale*,
  until it is [forgotten](/pulsix/user/items/#forgetting-an-item): after seven days by
  default, or at once from the host page.
- A host holds at most 4096 different readings. On a host that creates many short-lived
  containers under new names — a CI runner, or `docker compose run` without `--rm` — the
  list can fill up before old containers are forgotten; once it is full, new readings,
  from this check or any other on the host, are not recorded. **Only labeled containers**
  keeps the list to the containers you want watched.

## Resource usage

With **resources** on, the check also measures what each container uses. It is off by
default, because asking the engine for a container's usage is its most expensive request
and adds up to seven readings per container.

- Processor use is the container's own processor time against the time passed: 100
  means one full core, so a container busy on two cores reads 200. This holds on Windows
  too, where the engine's own figure counts all cores as 100.
- `docker.memory_percent` is measured against the container's memory limit, or the
  host's memory when it has none. Windows containers do not report it.
- The network readings are only reported for containers with a network of their own,
  not for those that share the host's or another container's network, or have none.
- Processor use and the per-second readings appear one check interval after you turn
  the option on, and again one interval after a container is recreated or restarted.
  Memory appears at once. See [Rates](/pulsix/reference/checks/how-checks-work/#rates).
- A stopped container reads 0 on the values it showed while running, instead of no
  data. A container the check has not seen running since it started shows no usage
  until it runs.
- At most **100** containers per check carry these readings: running and paused
  containers first, by name, then stopped ones that still show their zeros, by name.
  `docker.containers_unsampled` counts the ones left over; a stopped container past the
  limit stops reporting usage altogether. This limit is fixed. To choose which containers
  are measured, use **Only labeled containers**.
- Turning the option off stops these readings, and alerts on them close.

## Docker Desktop on macOS

Docker Desktop may keep the engine's socket in your home folder rather than at
`/var/run/docker.sock`, and the agent, which runs as a system service, does not find it.
If the check shows *cannot reach*, set **socket** to the path Docker Desktop reports.
`docker context inspect` prints it as `Host`, for example
`unix:///Users/you/.docker/run/docker.sock`; leave off the `unix://` and write
`/Users/you/.docker/run/docker.sock`. The socket must be an absolute path, so a shortcut
such as `~/.docker/run/docker.sock` is refused; spell out
`/Users/<name>/.docker/run/docker.sock`.

## Default rules

No default rules. Useful rules to start with:

| Condition | Matches when |
|---|---|
| `docker.state == "exited"` | a container has stopped |
| `docker.state == "exited" and docker.exit_code != 0` | a container has stopped with an error |
| `docker.health == "unhealthy"` | a container's own health check is failing (`none` never matches) |
| `rate(docker.restart_count, 10m) > 0` | the restart count rose within the last 10 minutes: a restart loop |
| `docker.memory_percent > 90` for 5 minutes | a container is close to its memory limit |
| `docker.cpu_percent > 180` for 10 minutes | a container keeps close to two full cores busy |

See [Rule expression syntax](/pulsix/reference/rule-expression-syntax/) for `rate`.

## Errors

A collection is limited to 10 seconds in all, and at most 8 containers are looked at at
once (8 usage requests at once with **resources**).

- **The engine cannot be reached** — no socket, permission denied, the engine stopped,
  no answer in time: the host's counts (`docker.containers_running`,
  `docker.containers_total`, `docker.containers_unreported`, and with **resources**
  `docker.containers_unsampled`) show *collection failed* with the cause, for example
  "docker: cannot reach /var/run/docker.sock: …" or "docker: engine did not answer in
  time: …". The containers' readings stop arriving and turn *stale*, and rules on them go
  *unknown* after three intervals, like any silent item.
- "docker: list containers: engine refused the request (status 400)", or another status:
  the engine refused to list its containers. Something other than a container engine may
  be listening on the socket.
- **One container cannot be looked at:** its four readings (`docker.state`,
  `docker.health`, `docker.restart_count`, `docker.exit_code`) show *collection failed*
  with "docker: inspect <name>: …"; the others keep reporting. A usage request that
  fails shows "docker: stats <name>: …" on that container's usage readings; with many
  containers on a slow engine this may read "docker: stats <name>: engine did not
  answer in time".
- **A name that cannot be reported:** a container whose name is longer than 512 bytes,
  is not valid text or contains a control character is left out and not counted in
  `docker.containers_running` or `docker.containers_total`, so it cannot cost the host's
  other readings. `docker.containers_unreported` counts these containers. A state or
  health word that breaks the [limits on what an agent
  reports](/pulsix/reference/checks/how-checks-work/#limits-on-what-an-agent-reports)
  shows *collection failed* on that reading instead.
- An agent from before this check existed does not run it; see [Older
  agents](/pulsix/reference/checks/how-checks-work/#older-agents).

## Examples

**Alert on a crashed container.** A `docker` check with **Containers** *All containers*,
and an expression rule with severity *crit*:

```
docker.state == "exited" and docker.exit_code != 0
```

A container that exited cleanly with code 0, or one opted out with
`pulsix.monitor: "false"`, does not match.

**Only the production containers, with their usage.** Give the containers the label
`pulsix.monitor=prod`, then set **Containers** to *Only labeled containers*, **Label**
to `pulsix.monitor=prod` and **Measure resource usage** on. Add a form rule
`docker.memory_percent > 90` for 5 minutes, severity *warn*.

**A Mac with Docker Desktop.** Add a `docker` check bound to that host only, with
**Docker socket** set to `/Users/<name>/.docker/run/docker.sock`. If a `docker` check
already covers a group of hosts, give this one the same key: the narrower definition
wins on that host (see [Which definition
wins](/pulsix/user/monitoring/#which-definition-wins)).

## Related pages

- [Monitoring: watching Docker containers](/pulsix/user/monitoring/#watching-docker-containers)
- [How checks work](/pulsix/reference/checks/how-checks-work/)
- [Items and decisions](/pulsix/user/items/)
- [Rules and states](/pulsix/user/rules-and-states/)
- [Rule expression syntax](/pulsix/reference/rule-expression-syntax/)
- [Proxmox VE check](/pulsix/reference/checks/proxmox/)

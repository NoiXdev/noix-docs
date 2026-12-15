---
title: Checks
description: Every check Pulsix can run, what it watches and where it runs, with a page of its own for each.
sidebar:
  label: Overview
  order: 0
---

A **check** measures one thing and reports readings; [rules](/pulsix/user/rules-and-states/)
turn those readings into *ok*, *warn*, *crit* or *unknown*. Each check below has its own
page with its parameters, its readings, its default rules and examples. What all checks
have in common is on [How checks work](/pulsix/reference/checks/how-checks-work/).

**Where it runs:** *agent* checks run on the host's own agent and look at the host from
inside. *Pulsix server* checks connect to the host from outside, the way a visitor would,
and need no agent; agents in your [monitoring groups](/pulsix/user/monitoring/#monitoring-groups)
can probe them as well (see [Vantage points](/pulsix/reference/checks/vantage-points/)).

## The host

| Check | What it watches | Runs on |
|---|---|---|
| [`cpu`](/pulsix/reference/checks/cpu/) | Processor usage and load averages | agent |
| [`memory`](/pulsix/reference/checks/memory/) | Memory and swap in use | agent |
| [`disk`](/pulsix/reference/checks/disk/) | Space and inodes used per mount | agent |
| [`network`](/pulsix/reference/checks/network/) | Traffic, errors and drops per interface | agent |
| [`uptime`](/pulsix/reference/checks/uptime/) | Time since the host started | agent |
| [`service`](/pulsix/reference/checks/service/) | State of system services | agent |

## Hardware

| Check | What it watches | Runs on |
|---|---|---|
| [`temperature`](/pulsix/reference/checks/temperature/) | Temperature sensors | agent |
| [`smart`](/pulsix/reference/checks/smart/) | Disk health from SMART data | agent |
| [`raid`](/pulsix/reference/checks/raid/) | Linux software RAID arrays | agent |
| [`zfs`](/pulsix/reference/checks/zfs/) | ZFS pool health, space and scrubs | agent |

## Containers and virtualization

| Check | What it watches | Runs on |
|---|---|---|
| [`docker`](/pulsix/reference/checks/docker/) | Container state, health, restarts and resource usage | agent |
| [`proxmox`](/pulsix/reference/checks/proxmox/) | Proxmox VE nodes, guests, storages and clusters | agent |

## Databases

| Check | What it watches | Runs on |
|---|---|---|
| [`postgres`](/pulsix/reference/checks/postgres/) | PostgreSQL connections, replication and database sizes | agent |
| [`mysql`](/pulsix/reference/checks/mysql/) | MySQL and MariaDB connections, replication and slow queries | agent |
| [`redis`](/pulsix/reference/checks/redis/) | Redis and Valkey memory, clients, replication and persistence | agent |

What the three share: [Database checks](/pulsix/reference/checks/database-checks/).

## Web servers

| Check | What it watches | Runs on |
|---|---|---|
| [`nginx`](/pulsix/reference/checks/nginx/) | nginx connections and requests; nginx Plus zones and upstreams | agent |
| [`apache`](/pulsix/reference/checks/apache/) | Apache httpd workers and requests | agent |
| [`caddy`](/pulsix/reference/checks/caddy/) | Caddy requests, errors and upstreams | agent |
| [`phpfpm`](/pulsix/reference/checks/phpfpm/) | PHP-FPM pools: processes, queue and requests | agent |

What the four share: [Web server checks](/pulsix/reference/checks/web-server-checks/).

## Your own programs

| Check | What it watches | Runs on |
|---|---|---|
| [`script`](/pulsix/reference/checks/script/) | Whatever a command you define on the host reports | agent |

## From outside the host

| Check | What it watches | Runs on |
|---|---|---|
| [`icmp`](/pulsix/reference/checks/icmp/) | Whether the host answers ping, loss and round trip | Pulsix server, agents as probing points |
| [`tcp`](/pulsix/reference/checks/tcp/) | Whether a port accepts connections, and what it answers | Pulsix server, agents as probing points |
| [`http`](/pulsix/reference/checks/http/) | Websites and HTTP APIs: status, timing, content, certificate | Pulsix server, agents as probing points |
| [`tls`](/pulsix/reference/checks/tls/) | A TLS service's certificate and handshake | Pulsix server, agents as probing points |
| [`dns`](/pulsix/reference/checks/dns/) | Whether a name resolves, and to what | Pulsix server, agents as probing points |
| [`snmp`](/pulsix/reference/checks/snmp/) | Switches, printers, UPSs and other SNMP devices | Pulsix server |

What these share: [Checks from the Pulsix server](/pulsix/reference/checks/server-checks/),
[Vantage points](/pulsix/reference/checks/vantage-points/) and
[Assertions](/pulsix/reference/checks/assertions/).

## Planned

None of this exists yet: `inodes` as a check of its own, `process` by name or pattern,
and `heartbeat` on the host; multi-step `http` flows and page rendering, and confirming
a failure by an immediate second look from another place, from outside.

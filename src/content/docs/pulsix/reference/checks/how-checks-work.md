---
title: How checks work
description: What every check has in common — its definition, its readings and items, what happens when a reading cannot be taken, and the limits on what an agent reports.
sidebar:
  label: How checks work
  order: 1
---

A **plugin** is the code behind a check: what it measures and what it reports. You do not
install plugins. Every agent carries the ones that run on a host, the Pulsix server
carries the ones that check a host from outside, and a **check definition** says which
plugin runs, with which parameters, how often and on which hosts. This page covers what
all of them share; each plugin's own page, listed in the [overview](/pulsix/reference/checks/),
covers the rest.

## Check definitions

A check is set up under **Checks → New check** (see [Changing what is
measured](/pulsix/user/monitoring/#changing-what-is-measured)) or, for a check that only
one host needs, in that host's `agent.yaml` (see [below](#checks-in-agentyaml)). Every
definition has these fields, whatever its plugin:

| Field | Meaning |
|---|---|
| **Plugin** | What is measured. The check form names each plugin in plain words, for example *Disk* or *PostgreSQL*; each plugin's page gives the name |
| **Key** | The name the check's readings are stored under. 1 to 63 characters: lowercase letters, digits and `-`, not starting with `-`. Defaults to the plugin's name. Keys starting with `local-` are kept for checks in `agent.yaml` |
| **Parameters** | What the plugin takes, listed on its page. A parameter left empty means the plugin's default |
| **Interval** | How often the check runs, from 10 seconds to 24 hours |
| **Binds to** | The whole organization, a [monitoring group](/pulsix/user/monitoring/#monitoring-groups) or one host. Where several definitions with the same key cover a host, the narrowest wins |
| **Enabled** | Off keeps the definition but stops the check wherever it applies |

Six checks are set up for every new organization: [`cpu`](/pulsix/reference/checks/cpu/),
[`memory`](/pulsix/reference/checks/memory/), [`disk`](/pulsix/reference/checks/disk/),
[`service`](/pulsix/reference/checks/service/) (watching `sshd`),
[`network`](/pulsix/reference/checks/network/) and [`uptime`](/pulsix/reference/checks/uptime/).
Every other check is added by you.

## Readings

A plugin reports **readings** and nothing else: no state, no severity, no verdict of its
own. [Rules](/pulsix/user/rules-and-states/) turn a reading into *ok*, *warn*, *crit* or
*unknown*; a plugin only produces the number or word underneath.

- A reading is either a **number** or a **word**. Numbers have graphs. Words, such as
  `service.state` or `docker.health`, do not, because there is no line to draw through
  `active` and `failed`; a rule compares them against a set of words.
- Each reading has a name such as `disk.used_pct`. The part before the first dot names
  the plugin; a rule names the reading it judges.
- Readings a host does not offer are simply absent. A rule on a reading a host never
  reports has nothing to judge there.

## Items

Most plugins report **per item**: each mount, each service, each container, each
database. The item is the name the plugin gives it, for example `/var` for a mount or
`nginx.service` for a unit. Readings about the host as a whole, such as `cpu.used_pct`,
or the number of disks a `smart` check found, belong to the **whole host** instead.

- Every item a check reports is recorded the first time it is seen, and listed on the
  host page. An item can be [ignored](/pulsix/user/items/#ignoring-an-item) without
  stopping its readings.
- An item that stops reporting — an unmounted disk, a removed container — is marked
  *stale*. Rules on it go *unknown* once nothing has arrived for three intervals.
- A stale item is [forgotten](/pulsix/user/items/#forgetting-an-item) after seven days
  by default, or at once with **Forget** on the host page. A single reading an item
  stopped sending while its others keep arriving shows as *No longer reported* and is
  forgotten after the same period.
- Some items can **wait** instead of going stale: a disk the `smart` check leaves asleep,
  a ZFS pool that is exported on purpose. Their other readings keep their last state and
  alerts until the item is back. The pages of those checks say when this happens.
- An item name is at most 512 bytes. A plugin leaves out an item whose name is longer, is
  not valid text or contains a control character, so one odd name cannot cost the host's
  other readings.
- A host holds at most **4096** different readings (check, item and reading together).
  Once it has that many, new ones are not recorded; the known ones keep reporting.

## Rates

Readings that end in `_per_s`, such as `net.rx_bytes_per_s`, are **rates**: the change of a counter since the check's previous reading of the same item,
divided by the time in between. A rate therefore reports nothing:

- in the first round after the check starts, the agent restarts or the check is edited;
- after the counter was reset, for example because the monitored server restarted.

The next round reports again. Two checks watching the same thing each measure over their
own interval.

## When a reading cannot be taken

- A reading that could not be taken shows *collection failed* with the reason, instead
  of a value. Pulsix records it as a collection error, and a rule on that reading goes
  *unknown*.
- A plugin that cannot measure one thing still reports the rest. A disk that has
  disappeared shows *collection failed* for its own mount while every other mount keeps
  reporting.
- Checks that talk to a server — the database and web server checks, the checks from the
  Pulsix server — report the server being down as a **reading** (`….up = 0`), not as a
  collection error, so a rule can raise an alert on it. Their pages say which readings
  carry the reason.
- When a check names a secret that is not in the host's `agent.yaml`, it shows *Secret …
  is not defined in agent.yaml on this host*. That is a configuration error and reads
  *unknown*.

## Rules and keys

A rule names a reading, such as `disk.used_pct`, and judges it on every check of that
plugin, whatever its key. A rule on `pg.up` judges every `postgres` check; a second
`disk` check under the key `disk-data` gets the same disk rules. The check form only
suggests the plugin's name as the key. To judge one check alone, scope a rule to a
single item and check key (see [Rules and states](/pulsix/user/rules-and-states/#where-a-rule-applies)).

Every organization starts with a set of [starter
rules](/pulsix/user/rules-and-states/#starter-rules). They are ordinary rules you can edit,
disable or delete; each plugin's page lists the ones on its readings under **Default
rules**.

## Checks in agent.yaml

Every check that runs on the agent can also be defined on the host itself, in the
`checks:` section of the agent's `agent.yaml`. Each plugin's page has an example. The
key must start with `local-`; `interval_seconds` is 10 to 86400 (default 60);
`params` takes the same parameters as the check form, with lists written as YAML lists.
The checks from the Pulsix server (`icmp`, `tcp`, `http`, `tls`, `dns`, `snmp`) cannot
be defined there.

```yaml
checks:
  local-data-disk:
    plugin: disk
    interval_seconds: 300
    params:
      mounts: [/srv/data]
```

The full rules — what a mistake costs, limits, the same key as a check from Pulsix —
are in [Agent configuration](/pulsix/reference/agent-configuration/#checks-defined-on-the-host).
Such checks appear on the host page as *Defined on the host* (see [Local
checks](/pulsix/user/monitoring/#local-checks)).

## Older agents

An agent from before a plugin existed does not run it: the check shows no readings on
the host page until the agent is updated, and the rest of its checks keep running
meanwhile. The same goes for a parameter added later: an older agent ignores or refuses
it, as the plugin's page says. Update the agent before relying on a new check.

## Limits on what an agent reports

Pulsix bounds what an agent reports, so one host cannot fill the store:

- A **word** reading, such as `service.state`, is at most 512 bytes. An agent that
  reports a longer one has the whole batch of results refused. The built-in plugins
  report short fixed words and never get near it; a plugin that meets a longer word
  shows *collection failed* on that reading instead.
- An **error text** — the reason a collection failed — is cut at 2048 bytes, on a
  character boundary. The failure itself is still recorded.
- An agent that sends results faster than a host can legitimately produce them is
  slowed down: the Pulsix server accepts them later, nothing is dropped. A single
  message of more than 1000 readings is refused.

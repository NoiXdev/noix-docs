---
title: Vantage points
description: How a check from outside the host is probed from agents in your own networks as well as from the Pulsix server, and how their results combine.
sidebar:
  label: Vantage points
  order: 71
---

By default a [check from the Pulsix server](/pulsix/reference/checks/server-checks/) runs
from the Pulsix server alone, so "the site is down" and "the server's line to it is down"
look the same. A **vantage point** (*probing point* in the app) is a place a check is
probed from: the Pulsix server, or an agent in one of your [monitoring
groups](/pulsix/user/monitoring/#monitoring-groups). With several of them, a check tells a
failing target apart from one failing network path.

The [`icmp`](/pulsix/reference/checks/icmp/), [`tcp`](/pulsix/reference/checks/tcp/),
[`http`](/pulsix/reference/checks/http/), [`tls`](/pulsix/reference/checks/tls/) and
[`dns`](/pulsix/reference/checks/dns/) checks can have agent vantage points.
[`snmp`](/pulsix/reference/checks/snmp/) always runs from the Pulsix server, because it
always names a secret (see [Things to know](#things-to-know)).

## Parameters

Every check from the Pulsix server has four parameters for this. In the check form they
are under *Probing points*:

| Parameter | Field in the check form | Type | Default | Allowed values |
|---|---|---|---|---|
| `vantage_manager` | *Probe from the Pulsix server* | on/off | on | The Pulsix server probes the host too |
| `vantage_groups` | *Probe from the agents of these groups* | list | none | Monitoring groups whose agents probe the host, at most 8, each once |
| `agents_per_group` | *Agents per group* | number | 3 | How many agents of each group probe, 1 to 10 |
| `fail_policy` | *The check is down when* | choice | `any` | `any` (*any probing point sees it down*), `majority` (*most probing points see it down*), `all` (*every probing point sees it down*) |

- A check that names no group runs from the Pulsix server alone, as before.
- At least one vantage point is needed: *Probe from the Pulsix server* can only be
  switched off when a group is named. Otherwise saving fails with "a check needs at
  least one vantage point".
- In the form, groups are picked by name. *Agents per group* and *The check is down
  when* appear once a group is chosen.
- A group that does not exist is refused when the check is saved.

## Which agents probe

For each group, Pulsix takes the hosts in the group whose agent is online and able to
probe, and picks up to **agents_per_group** of them. A parent group counts the hosts of its child
groups too, so it gains their agents. The checked host itself is never
picked.

- **An agent that cannot probe is skipped.** That is an agent from before vantage points
  existed, a host whose owner turned probing off in its `agent.yaml` (see [Probes:
  probing for other hosts](/pulsix/reference/agent-configuration/#probes-probing-for-other-hosts)),
  and a device from a rollout link whose user did not agree to probing (see [Probing
  other hosts](/pulsix/user/agents/#probing-other-hosts)).
- **The choice is stable.** It does not change from one moment to the next. When an
  agent goes offline, only the checks it was probing move to another agent of the
  group.
- **An agent in two groups probes once.** When two of a check's groups both pick the
  same agent, it probes the check once and counts for both.
- **The choice is renewed about every 30 seconds**, so a new agent, an agent that went
  offline or a change to a group takes effect within that time.
- **An agent probes at most 200 checks.** When a host would get more, the next agent of
  the group by the same stable order takes the rest. A group with too few agents gives
  fewer vantage points than **agents_per_group** asks for.

## The fail policy

Only vantage points with a **recent result** take part in the vote. A vantage point is
left out when its latest result is older than two intervals plus 30 seconds, or when its
probe could not be made (a *collection failed* result, for example an address its
agent refuses). Of the rest, a vantage point is *down* when its `….up` reading is 0.

| Policy | The check is down when | In the form |
|---|---|---|
| `any` | at least one vantage point is down | *any probing point sees it down* |
| `majority` | more than half of them are down | *most probing points see it down* |
| `all` | every one of them is down | *every probing point sees it down* |

For example, a check probed from the Pulsix server and from two agents in a group
`branch-offices`: with `any`, one office losing its line is enough to mark the site
down; with `majority`, two of the three must see the failure; with `all`, only when none
of them can reach it.

If no vantage point has a recent result, the check shows *collection failed* with "no
vantage point has a recent result" on every reading, like a check that cannot be
probed. Its state is *unknown*, so the *… check down* rules do not fire.

### What the check's own readings show

The check's readings (`http.up`, `http.response_ms` and so on) carry the combined
verdict, so rules, alerts and the fleet view work as they do for a check from the
Pulsix server alone. When the verdict is down, the readings are those of the first
vantage point that saw it down; when it is up, those of the first one that saw it up.
The order is the Pulsix server first, then agents by host name.

The combined result is worked out once per interval of the check. It follows the
agents' results with a delay of up to one interval, so a failure seen from an agent may
take that long to show in the check's own readings.

To judge each vantage point on its own instead of the combined verdict, use a [rule on
single probing points](/pulsix/user/rules-and-states/#rules-on-single-probing-points).

## On the host page

Under a check with vantage points, the host page names the fail policy, for example
*Down when any probing point sees it down*, and shows a table with one row per vantage
point:

| Column | Shows |
|---|---|
| *Probing point* | *Pulsix server* or the agent's host name |
| *Status* | *up*, *down* or *no result* (a result too old to count, or one that could not be made) |
| *Response time* | from the latest result: `icmp.rtt_ms`, `tcp.connect_ms`, `http.response_ms`, `tls.handshake_ms` or `dns.resolve_ms`; "—" when there is none |
| *Last result* | the age of the latest result |
| *Rules* | the verdict of the [rules on single probing points](/pulsix/user/rules-and-states/#rules-on-single-probing-points) for that row |

When the check has no vantage point at all yet (the Pulsix server does not probe it and
its groups have no agent to pick), it says *No probing point is assigned yet.*

The graph has a *Probing point* selector: *Combined* shows the check's own readings,
any other entry the history of one vantage point. The history of each vantage point is
kept for 90 days.

## Things to know

- **A check with a secret is probed from the Pulsix server only.** Credentials are never
  sent to agents. A check that names a **secret** cannot name groups ("checks with a
  secret are probed only from the Pulsix server"), so `snmp` checks always run from the
  Pulsix server. The same holds for an `http` check that sends a method other than `GET`
  or `HEAD`, headers or a body; see the [HTTP check](/pulsix/reference/checks/http/).
- **Checks shared by the installation run from the Pulsix server.** Their form has no
  vantage parameters (see [Checks shared by the
  installation](/pulsix/user/monitoring/#checks-shared-by-the-installation)).
- **An agent probes from where it is.** The result describes the network path from that
  agent's machine, with its firewall and its DNS resolver, not from the Pulsix server.
- **Agents refuse fewer addresses than the Pulsix server.** An agent refuses its own
  loopback, link-local, unspecified, multicast and broadcast addresses and cloud
  metadata addresses, plus the ranges its owner lists under `probes.deny_cidrs` in its
  `agent.yaml`. The networks your administrator excluded for the server
  (`PULSIX_PROBE_DENY_CIDRS`) do not apply on agents, so a check with agent vantage
  points reaches whatever the agent's network reaches: choose the groups accordingly. A
  target an agent refuses shows *collection failed* for that vantage point, with
  "target address not allowed" or "target address not allowed by the agent's local
  policy", and counts as having no result.
- **Agents carry extra work.** An agent runs at most four probes at a time. A few checks
  per host add little traffic.
- **ICMP from an agent** needs the same permission to ping as on the server, on the
  agent's machine; see the [Ping check](/pulsix/reference/checks/icmp/#platforms).
- **Assertions need a recent agent.** An agent that is too old to judge a check's
  assertions reports them as not evaluated; see [Older agents as probing
  points](/pulsix/reference/checks/assertions/#older-agents-as-probing-points).
- **A group used as a vantage point cannot be deleted.** Remove it from the checks that
  name it first; the error lists them.

## Related pages

- [Checks from the Pulsix server](/pulsix/reference/checks/server-checks/)
- [Rules on single probing points](/pulsix/user/rules-and-states/#rules-on-single-probing-points)
- [Monitoring groups](/pulsix/user/monitoring/#monitoring-groups)
- [Probes: probing for other hosts](/pulsix/reference/agent-configuration/#probes-probing-for-other-hosts)
- [Monitoring: web and port monitoring](/pulsix/user/monitoring/#web-and-port-monitoring)

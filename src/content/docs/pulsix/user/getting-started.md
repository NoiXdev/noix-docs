---
title: Getting started
description: Log in, find your way around, and add the first host.
sidebar:
  order: 1
---

## Logging in

Open the address your administrator gave you. Log in with e-mail and password, then
confirm with your authenticator app, or use *Sign in with a passkey* if you have
registered one. New accounts start from an invitation link and are asked to set up a
second factor before anything else.

## The interface

- **Sidebar**: the organization switcher at the top, then Dashboard, Hosts, Fleet,
  Groups, Playbooks, Jobs, Monitoring, Alerts, Workers, API Explorer and Settings.
- **Top bar**: global search (`⌘K` / `Ctrl+K`), the zone filter that narrows every
  list to one location, and notifications.
- **Dashboard**: host states, open alerts, recent jobs and the health of every zone.

## First host

1. *Hosts → Add host*: name, zone and tags.
2. Choose what Pulsix should do with the host: **Monitored** installs an agent and/or
   runs remote checks, **Managed** registers SSH access for playbooks. Both can be
   enabled independently.
3. Follow the on-screen install command for the agent (see
   [Agents](/pulsix/user/agents/)), or enter SSH details.

See [Hosts](/pulsix/user/hosts/) for details.

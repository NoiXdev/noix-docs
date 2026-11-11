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
second factor before anything else. If you forgot your password, use *Forgot
password?*; see [Account and security](/pulsix/user/account-and-security/#forgot-your-password).

## The interface

- **Sidebar**: the organization switcher at the top, then Dashboard, Hosts, Fleet,
  Groups, Playbooks, Jobs, Monitoring, Alerts, Workers, API Explorer and Settings.
- **Top bar**: global search (`⌘K` / `Ctrl+K`), the zone filter that narrows every
  list to one location, and notifications.
- **Dashboard**: host states, open alerts, recent jobs and the health of every zone.
- **Settings**: a navigation on the left groups the pages into *Organization*
  (General, Members, Activity, API tokens), *Alerting* (Notifications, Alert routes,
  On-call rotations; operators and above) and *Instance* (instance administrators
  only). This documentation names a settings page by its group, for example
  *Settings → Organization → Members*. On a narrow screen the navigation becomes a
  list to choose from at the top.

## First host

1. *Hosts → Add host*: name, zone and tags.
2. Choose what Pulsix should do with the host: **Monitored** installs an agent and/or
   runs remote checks, **Managed** registers SSH access for playbooks. Both can be
   enabled independently.
3. Follow the on-screen install command for the agent (see
   [Agents](/pulsix/user/agents/)), or enter SSH details.

See [Hosts](/pulsix/user/hosts/) for details.

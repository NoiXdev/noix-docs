---
title: Getting started
description: Log in, find your way around, and add the first host.
sidebar:
  order: 1
---

## Logging in

Open the address your administrator gave you. Log in with e-mail and password, then
confirm with your authenticator app, or choose *Use a passkey* if you have
registered one. New accounts start from an invitation link and are asked to set up a
second factor before anything else. If you forgot your password, use *Forgot
password?*; see [Account and security](/pulsix/user/account-and-security/#forgot-your-password).

## The interface

- **Sidebar**: the organization switcher at the top, then three groups —
  *Infrastructure* (Hosts, Groups, Jump hosts, Credentials, Agents, Workers),
  *Monitoring* (Fleet, Alerts, Checks, Maintenance) and *Automation* (Repositories,
  Playbooks, Templates, Schedules, Runs) — then Settings. Entries your
  role may not use are hidden.
- **Top bar**: a host search (`⌘K` / `Ctrl+K` jumps to it) that opens the host list
  filtered by what you typed.
- An organization opens on its host list.
- **Account menu**: at the bottom of the sidebar. *Settings* there opens your personal
  settings (security, appearance, API tokens, activity) in the same settings navigation
  as the organization's pages below; see [Account and security](/pulsix/user/account-and-security/#your-settings).
  Every table works the same way, see [Working with lists](/pulsix/user/working-with-lists/).
- **Settings**: opening it switches the sidebar to one navigation for all settings, with
  *← Back to <organization>* on top. It groups the pages into *My account*,
  *Organization* (General, Members, Activity, API tokens, Secrets), *Alerting* (Notifications, Alert routes,
  On-call rotations; operators and above) and *Instance* (instance administrators
  only). This documentation names a settings page by its group, for example
  *Settings → Organization → Members*. On a narrow screen the navigation becomes a
  list to choose from at the top.

## First host

There are two ways in, depending on what Pulsix should do with the host:

- **To monitor it**, open *Agents → Enrol agent* and run the install command on the
  host. The agent creates the host in Pulsix and switches **Monitored** on (see
  [Agents](/pulsix/user/agents/)).
- **To run playbooks on it**, open *Hosts → Add host*, enter name, address, zone and
  tags, and switch **Managed** on. Then set the SSH user and credential on the host's
  page, under *Connection & SSH*. To monitor it as well, use **Enrol agent** on the
  same page's **Agent** card.

Both capabilities can be switched on independently on the same host.

See [Hosts](/pulsix/user/hosts/) for details.

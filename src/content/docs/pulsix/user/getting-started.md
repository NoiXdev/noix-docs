---
title: Getting started
description: Log in, find your way around, and add the first host.
sidebar:
  order: 1
---

## Logging in

Open the address your administrator gave you. Log in with e-mail and password, then
confirm with your authenticator app, or choose *Use a passkey* if you have
registered one. The code is entered in six boxes and sent with *Verify* (or *Enter*),
never by typing the sixth digit; an incomplete code is refused with *Enter all 6
digits.* After a refused code the boxes are cleared and ready for the next try. Notices
(for example that your session ended) and errors appear in boxes above the button, and
after a refused sign-in the cursor returns to the field to fix. The sign-in, lock and
setup pages follow your colour mode (*Light*, *Dark* or *System*). New accounts start from an invitation link and are asked to set up a
second factor before anything else. If you forgot your password, use *Forgot
password?*; see [Account and security](/pulsix/user/account-and-security/#forgot-your-password).

## The interface

- **Sidebar**: the organization switcher at the top (instance administrators also find
  *+ New organization* there), then three groups —
  *Infrastructure* (Hosts, Groups, Jump hosts, Credentials, Agents, Workers),
  *Monitoring* (Fleet, Alerts, Checks, Maintenance) and *Automation* (Repositories,
  Playbooks, Templates, Schedules, Runs) — then Settings. Entries your
  role may not use are hidden. On a narrow screen the sidebar is hidden; the menu button
  in the top bar opens the navigation as a drawer.
- **Top bar**: breadcrumbs that show where you are and take you back up, a host search
  (`⌘K` / `Ctrl+K` jumps to it; *Enter* opens the host list filtered by what you typed),
  the lock icon and the **bell** with your notifications, see
  [Notifications](/pulsix/user/account-and-security/#notifications).
  Notices about your session, a new version or demo mode appear as strips across the full
  width under the top bar.
- An organization opens on its host list.
- **Account menu**: at the bottom of the sidebar, showing your name, with the Pulsix
  version just above it. It offers *My account*, *API explorer*, a colour mode choice
  (*Light*, *Dark*, *System*) and *Log out*. *My account* opens your personal
  pages (security, appearance, profile, API tokens, activity) with a sidebar of their own;
  see [Account and security](/pulsix/user/account-and-security/#your-settings).
  Every table works the same way, see [Working with lists](/pulsix/user/working-with-lists/).
- **Settings**: opening it switches the sidebar to the settings navigation, with
  *← Back to <organization>* on top. It groups the pages into *Organization* (General,
  Members, Activity, API tokens, Secrets), *Alerting* (Notifications, Alert routes,
  On-call rotations; operators and above) and *Instance* (instance administrators
  only). This documentation names a settings page by its group, for example
  *Settings → Organization → Members*.

## First host

There are two ways in, depending on what Pulsix should do with the host:

- **To monitor it**, open *Agents → Enrol agent* and run the install command on the
  host. The agent creates the host in Pulsix and switches **Monitored** on (see
  [Agents](/pulsix/user/agents/)).
- **To run playbooks on it**, open *Hosts → Add host*, enter name, address, zone (type a
  new name to create the zone on the spot) and tags, and switch **Managed** on. Then set the SSH user and credential in the host's
  *SSH access* dialog (⋯ menu on its page). To monitor it as well, use **Enrol agent**
  on the *Connection* tab's **Agent** card.

Both capabilities can be switched on independently on the same host.

See [Hosts](/pulsix/user/hosts/) for details.

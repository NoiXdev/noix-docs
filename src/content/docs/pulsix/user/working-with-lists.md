---
title: Working with lists
description: Search, filter, sort and page every list, choose its columns, use the row menu and right-click, and set the density.
sidebar:
  order: 1.5
---

Every table in Pulsix (hosts, runs, alerts, members, tokens and the rest) works the
same way. This page describes what all lists share.

## Sorting

Click a column name to sort by it. The first click sorts ascending, the second
descending, and the third goes back to the list's default order. The arrow next to the
name shows the current direction. Columns without an arrow cannot be sorted.

Where the default order is a column's own, that column shows its arrow while you have
chosen no other: the checks by key, the monitoring groups in their tree order, and the
alerts newest first under *Open*. A first click on that column turns its direction. On
the Alerts list a click on a heading only turns its direction; the newest-first order
comes back with a click on *Open* that turns it down again.

The sort is part of the address (`?sort=name&order=desc`), so you can bookmark or share
it, and the Back button returns to it. Changing a filter keeps the sort.

## Search and filters

Every list has the same toolbar above it:

- **Search** narrows the list as you type; the cross clears it.
- **Quick filter chips** switch the most common filters on and off with one click, for
  example *Managed* or *Expired*. A pressed chip is active.
- **More filters:** a few filters are pickers (status, kind, zone and so on) right in
  the toolbar; the rarer ones sit behind **+ Filter**.
- **Active filters** appear as small pills; the cross on a pill removes that filter.
- **Reset** clears the search and every filter at once.
- While anything is filtered, the toolbar shows *N of M*, for example *3 of 6 agents*.

The [host list](/pulsix/user/hosts/#the-host-list) already has the redesigned filter bar:
the filters sit in one row with the *Columns* menu at its end, *Reset filters* clears them,
the count reads *N hosts* (the number that match, not *N of M*), and on a narrow screen
everything but the search folds behind a **Filter** button. Its footer reads *25 per page*
and *Page 1 / 2*.

The four pages under *Checks* (checks, monitoring groups, rules and item decisions) and the
Alerts list have the same filter bar. On the Checks pages the count shows while a search
or filter is on and reads *N of M*, for example *3 of 16 checks*; on the Alerts list it
reads *N alerts*, because the list is paged by the server.

The two lists under *Runs* (the runs and the run requests) have this filter bar too. On
the runs list *Status* and *Kind* are pickers and the rest sit behind **+ Filter**; on
the run requests *Status*, *Kind* and *Template* are pickers. Every filter that is set
shows as a pill, *Reset filters* clears them all, and while a filter is on the count reads *N
runs* or *N requests*.

The search, the filters, the sort and the page are all part of the address. Reload the
page, press Back, or share the link, and the list comes back exactly as it was.
Changing a filter or the search goes back to page 1.

Which filters a list offers follows what its rows contain:

| List | Filters |
|---|---|
| Hosts | search, zone, *Managed*, *Monitored*, *With active runs* |
| Runs | status, kind; trigger, schedule, template and dry or real runs under **+ Filter**; host (from a host's page) |
| Run requests | status, kind, template |
| Alerts | state, severity, host (from a host's page); scope, acknowledged and muted under **+ Filter** |
| Fleet | host search, state, zone, monitoring group, tag |
| Agents | search, status, *Outdated*; enrolment tokens: *Expired* |
| Credentials | search, kind, *Expiring soon*, *Expired*, *Unused* |
| Checks | search, plugin, state |
| Monitoring groups | search |
| Item decisions | verdict, check |
| Maintenance | search, status (active now, upcoming, past) |
| Rules | search, severity, state |
| Templates | search, playbook, scope |
| Schedules | status; template under **+ Filter** |
| Members | search, role, status |
| Activity | person, time range, object type |
| Tokens | search, kind, organization, *Expired* |
| Secrets | search, *Unused* |
| Notifications | channels: kind, status; alert routes: status |
| Users (instance) | search |
| Backups (instance) | kind, status |
| Groups | search, parent group, values, *Has a jump host* |

## Pages and page size

A list shows one page at a time. The footer reads, for example, *1–25 of 137 hosts*,
and has the page buttons and a *Rows per page* choice of 10, 25, 50 or 100. The page
size is one setting for all lists; changing it in any footer changes it everywhere, and
it is saved with your account (see [Appearance](/pulsix/user/account-and-security/#appearance)).
The big lists (hosts, runs, alerts, users, activity) are paged by the server, so the
total in the footer is always the number of rows that match your filter, not only the
rows loaded so far. Smaller lists are sorted and paged in the browser.

## Columns

*Columns* above a list opens a menu with one checkbox per column. Untick a column to hide
it, tick it to show it, and use the arrows (or drag a row) to change the order. The
first column, the one that names the row, is always shown. *Restore defaults* brings back
the columns a list starts with.

On the Checks pages and the Alerts list a long value wraps between its words inside its
column. A long note or an alert's reason shows two lines; point at it for the whole text,
or open the row. In a narrow window a list that does not fit scrolls sideways to its last
columns and the row menu.

Your choice is saved with your account, so it applies in every browser, and a tab that
comes back to the foreground picks up a change made in another tab. When a later version
of Pulsix adds a column that a list shows by default, it appears in your list too; the
columns you hid stay hidden. The *Appearance* settings page lists every list with its
saved columns and a *Reset*.

Your personal token list, *My activity* (under *My account*), the host list and a host's
*Runs* tab use a different columns menu: it has a search, you move a column by dragging
its handle (or with Space and the arrow keys), and a column you turn back on returns at
the end rather than at its old place. *Show all*, *Reset order* and *Reset* sit at its
foot. *My activity* has a filter bar with the time range and object type
chips, the columns menu and the page size.

## Opening a row

Click anywhere in a row to open it (on the host list, click the host's name). A row that has a page of its own — a host, a
group, a run, a playbook — opens that page; **Ctrl**-click (**⌘**-click on a Mac) or a
middle click on its name opens it in a new tab. A row without a page opens the dialog
you would otherwise reach through *Edit* in the row menu: checks, rules, maintenance
windows, alert routes, channels, rotations, repositories, job templates, secrets,
jump hosts, tokens, monitoring groups and item decisions. Alerts unfold their timeline
under the row, credentials open their details. A viewer's press on a monitoring group
opens its *Hosts*.
Links and buttons inside a row keep doing their own thing, and with the keyboard
**Tab** reaches each row's name and **Enter** opens it.

When your role may not edit an item, its row does not open the edit dialog; the
row menu still shows what you may do.

## The row menu

The **…** button at the end of a row opens the actions for that row. Actions that used
to be buttons inside a row are here now:

- **Alerts:** *Acknowledge* and *Unacknowledge*, *Snooze* and *Unsnooze*, and *Show
  timeline* or *Hide timeline*, which unfolds or folds the alert's history under its row.
- **Jump hosts:** *Pin host key* and *Unpin host key*.
- **Repositories, job templates and schedules:** their run, sync, edit and delete
  actions.
- **Alert routes:** *Enable* and *Disable*.
- **Hosts:** *Open*, *Edit*, *Run command*, *Run template…*, *View active runs* (when
  the host has any), the capability switches and *Delete…*.
- **Runs:** *Open*, *Cancel run* for a run that is queued or running (stopping a
  Terraform apply that has not finished asks first), and, for an admin, *Start anyway…*
  on a run that waits for a Terraform apply.

You only see the actions your role may use; a viewer's menu is shorter. Actions that
destroy something still ask for confirmation.

On the Checks pages and for a server's status pages, *Delete…* (or *Remove*) asks in a
question that names what goes. While the deletion runs, the question stays open and
shows that it is busy; if it is refused, the reason shows inside the question (on the
Checks pages after *Deleting failed:*), which stays open so you can read it or cancel. When the deletion succeeds the question closes
and the row is gone.

**Right-click** a row for the same menu at the pointer. When the row opens a page, it
also offers *Open in new tab* and *Copy link*. On the host list, *Open* is itself a link
instead: the browser's own menu on it opens the host in a new tab or copies the link.

## On a phone

On a narrow screen the lists under *Checks* (except the tree of monitoring groups), the
Alerts list and the two lists under *Runs* show every row as a card: the row's name at the top, its state or
severity at the top end, and the other columns as label and value lines below. The
filters fold behind a **Filter** button, and a sort control above the cards replaces the
column headings. The tree of monitoring groups
scrolls sideways instead; its search results show as cards.

## Trees

The monitoring groups list is a tree. A group with child groups has an arrow before
its name: press it to fold or unfold the groups under it, or use the left and right
arrow keys on the row. A search lists the matching groups flat, each with its path.

## Grouping

The host list can group its rows by zone, each zone under a header row that folds and
unfolds, with its count and the health of its hosts. It is on by default when the
organization has more than one zone, and your choice is saved with your account. See
[Grouped by zone](/pulsix/user/hosts/#grouped-by-zone).

## Density

Density sets how much space a row takes: *Comfortable* (the address of a host under its
name, more air), *Standard* and *Compact* (tight rows, smaller type). Choose it under
*Settings → Appearance*; it applies to every list.

## Active runs on the hosts list

The *Active runs* column shows how many runs on a host have not finished yet (queued,
claimed, running or being cancelled), for example **2 running**. The number is a link
to the runs list, filtered to that host's live runs. A **With active runs** chip above
the list shows only the hosts that have some, and the runs list has *Active* in its
status filter.

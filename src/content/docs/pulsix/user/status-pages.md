---
title: Status pages
description: Public pages that show customers how your services are doing, with history, incidents and announced maintenance.
sidebar:
  order: 7
---

A status page tells the people who depend on your services how those services are
doing, without an account and without revealing anything about the servers behind them.
Visitors see only the components you add, under names you choose, and what you write.
Server names, addresses, check names, alerts and measurements are never shown.

An organization can have as many status pages as it needs, for example one per customer.
Every member sees the pages; operators and above create and edit them (see
[Team and roles](/pulsix/user/team-and-roles/#roles)).

## Creating a page

Open **Status pages** in the sidebar and choose **New status page**:

| Field | What it decides |
|---|---|
| **Name** | The heading visitors see |
| **Address** | Part of the page's URL: 3 to 40 lower-case letters, digits and hyphens, starting with a letter and not ending with a hyphen. Unique across the whole installation; a few words such as `www`, `api` and `admin` are reserved |
| **Language** | English or German, used when the visitor's browser asks for neither |
| **Time zone** | Where a day of the history starts and ends, and the zone maintenance times are shown in |

A page also has an optional description, shown under its name.

### The page's URL

The list and the page editor show the URL with a copy button. It is
`<server address>/status/<address>`, or `https://<address>.<status domain>` when the
installation has a status domain (see
[Environment variables → Status pages](/pulsix/admin/configuration/environment-variables/#status-pages)).
A page has no URL as long as the installation is not reached over https.

Changing a page's address ends the old URL at once, with no redirect, because a later
page could take the old address.

### Publishing

A new page is not published. Until you switch **Published** on, its URL answers
exactly as if no such page existed. **Open page** in the editor opens the public page.

### Custom domain

A page can also be reached at your own address, such as `status.example.com`. In the page
editor's **Custom domain** section:

1. Enter the domain and save.
2. At your DNS provider, create the TXT record the page shows: name
   `_pulsix-status.<your domain>`, value the code shown.
3. Point the domain at the status pages: a CNAME record to the host the page names, or
   A/AAAA records with that host's addresses.
4. Choose **Verify now**.

The domain is served only once it is verified, and it is checked again every 6 hours.
If the record is missing for three checks over at least 24 hours, the domain stops being
served until the record is back and a check succeeds. The editor shows the state
(*Waiting for verification*, *Verified*, *Verified, last checks failed*, *No longer
verified*) and the last check's result.

- A domain can serve only one status page in the whole installation.
- Changing or removing the domain stops the old one at once; a new domain needs its own
  record.
- Not allowed: names with accents or other non-Latin letters, IP addresses, the
  installation's own addresses, and names under the installation's status domain.
- Visitors need a certificate for the domain; your administrator sets that up (see
  [Environment variables → Status pages](/pulsix/admin/configuration/environment-variables/#status-pages)).

Anyone who can view status pages sees the domain and its record; changing it, removing it
or running **Verify now** needs permission to edit status pages.

### Appearance

The page editor's **Appearance** section changes how a page looks; the preview shows
the top of the public page with your unsaved values.

- **Logo**: PNG or JPEG, at most 256 KB and 1 024 × 1 024 pixels. It is converted when
  you upload it, so visitors always get a clean PNG. Very detailed photos can be refused
  as too large after conversion; use a simpler or smaller image.
- **Accent colour**: colours the header band and the links in incident text. Text on it
  is black or white, whichever reads better. Links keep the standard colour where the
  accent would be hard to read. The state colours (green, amber, red, blue, grey) never
  change, so visitors read them the same way on every page.
- **Labels**: your own words, per language, for *Operational*, *Degraded performance*,
  *Outage*, *Under maintenance*, *No data* and the *All systems operational* banner, up
  to 40 characters each. An empty field keeps the default.
- **Let search engines index this page**: off by default. When on, the page no longer
  asks search engines to stay away. Addresses without a published page always do.

## Components

A component is one line on the page. It is one of:

| Kind | Its state is |
|---|---|
| **Server** | The server's overall state |
| **Monitoring group** | The worst state among the group's servers, including those of its child groups. Client devices in the group do not count, and neither do servers without data |
| **Check** | The worst state of one check on one server, or of one item of it (one disk, one service) |

Client devices cannot be added: a laptop that is switched off is not an outage.

Each component has a **display name**, an optional one-line **description** and a place
in the order (move it up or down). The display name is never filled in for you, so
nothing internal reaches the page unless someone types it.

**Sections** are optional headings that group components, such as "Websites" or "Mail".
Components without a section are listed first. Deleting a section keeps its components;
they move to the top.

When a server or monitoring group is deleted, its components disappear from every page.

### From a server or group

The host page has a **Status pages** card listing every page the server appears on.
Operators can add it to a page there (**Show on status page…**: page, display name,
section) or remove it. **Remove** asks first, in a question that names the component and
the page; it stays open while the removal runs, and if the removal is refused the reason
shows inside the question. A monitoring group's **Hosts** dialog has the same card.

### States

| State | Shown when |
|---|---|
| **Operational** | Everything is OK |
| **Degraded performance** | Something is at warning |
| **Outage** | Something is critical |
| **Under maintenance** | An active maintenance window covers it. For a group, when every server of the group is covered; otherwise the covered servers are left out. A silence does not count |
| **No data** | Nothing is measured yet, or the state is unknown |

The editor previews the state each component would show right now, and the overall
state of the page.

## Incidents

An incident is what you tell visitors about a problem, in your own words. It has a
public **title**, a **status** (*Investigating*, *Identified*, *Monitoring*,
*Resolved*), an **impact** you state (*Degraded performance* or *Outage*) and
timestamped **updates**. It appears on one or more pages and can name affected
components of those pages.

Open the **Incidents** tab under **Status pages**. The list shows open incidents first and
filters by page and status; *On no page* means the pages it appeared on were deleted.
**New incident** asks for the title, impact, status, the first update, the pages and the
affected components.

- **Posting an update**: choose the status and write the text. The incident takes that
  status; *Resolved* resolves it, and a later update with another status reopens it.
- **Editing an update** is for typo fixes: it keeps its time and status, and the
  activity feed keeps the replaced text. Any update except the first can be deleted; the
  incident then takes the status of the newest remaining one.
- **Deleting an incident** removes it from every page.

### Formatting

Updates support a small set of formatting: paragraphs (a blank line), line breaks,
`**bold**`, `*italic*`, `` `code` ``, lists starting with `- `, and links
`[text](https://…)` (only `https`, `http` and `mailto`). Anything else is shown as
plain text. The **Preview** tab shows exactly what visitors will see.

### Starting from a server, group or alert

**Create incident** on a server's *Status pages* card, in a monitoring group's *Status
pages* card, and **Create incident…** in an alert's menu in the alerts list open the
same dialog, with the pages and components that show that server or group already
selected. The title starts empty: nothing from the alert is copied. An incident started
from an alert remembers it; only members who can see alerts see that link.

Viewers see incidents; operators and above create, update and delete them.

## What visitors see

At the top, the page's name and description, then a banner: **All systems operational**,
or the worst current state. Components showing *No data* do not darken the banner.

Open incidents follow right under the banner, with their status, impact, affected
components and updates, newest first, times in the page's time zone. A page lists up to
20 open incidents and shows the newest 10 updates of each, with a note on how many
earlier updates there are. While an incident is open, the banner shows at least its
impact (*Outage* red, *Degraded performance* amber) even if the measurements look fine;
the components keep their measured state and the affected ones get an **Incident** tag.

Below it, each component with its name, description and current state, plus:

- **90 daily bars.** Red: more than a minute of outage that day. Amber: more than a
  minute of degraded performance. Blue: maintenance, nothing worse. Green: the state was
  known for more than half the day. Grey: no data. Hovering a bar shows the date and the
  minutes of outage and degraded performance.
- **Uptime** over the 90 days: outage time against all time the state was known.
  Maintenance and time without data count on neither side, and an outage never rounds
  up to 100 %. A component with nothing measured yet shows "—".

The history starts on the day a component is added; earlier days are grey. Days are
counted in the page's time zone.

Hovering a day also names the incidents that were open on that component that day.
Resolved incidents stay listed, collapsed, under **Past incidents** for 14 days (up to
10).

Below the components, **Scheduled maintenance** lists the maintenance you announced on
this page (see [Announcing maintenance](/pulsix/user/maintenance-windows/#announcing-maintenance-on-status-pages)):
windows running now (*In progress*) and those starting within the next 14 days
(*Scheduled*), each with its public title, start and end in the page's time zone, and
public text. A repeating window shows only its current or next occurrence. Finished
maintenance drops off the list and stays visible as blue time in the bars. The section
is hidden when nothing is announced.

At the bottom of the page, a small form lets visitors subscribe to updates by e-mail,
with your privacy link under it when you set one. It appears only while
[e-mail subscriptions](#e-mail-subscriptions) are switched on for the page.

The page is in English or German, following the visitor's browser and otherwise the
page's language. It works on phones and in dark mode and needs no scripts. Search
engines are asked not to index it.

### Summary for other websites

`<page URL>/summary.json` gives the same information in machine-readable form: the
page name, the overall state, each component's name and state, open incidents (title,
status, impact, time of the latest update) and announced maintenance (title, start,
end). States are always the words `operational`, `degraded`, `outage`, `maintenance`
and `no_data`, whatever labels you chose. Other websites may load it directly from the
browser, for example to show your state on a support page. It refreshes at most every
30 seconds, and an unpublished page has no summary.

An address with no published page, whether it does not exist or is not published, shows
the same "Page not found". Changes, publishing and unpublishing included, show within
30 seconds. Each visitor address can open about 120 pages a minute.

## E-mail subscriptions

Visitors can ask to be e-mailed when something changes on a page. Subscriptions are off
by default and set per page, in the page editor's **E-mail subscriptions** section.

### Turning them on

Switch on **Visitors can subscribe by e-mail** and save. The switch is available only
when:

- the installation can send e-mail: an administrator has set up outgoing mail under
  *Settings* (see [Mail](/pulsix/admin/configuration/mail/)); and
- status pages have a public address, because the e-mails link back to the page (see
  [The page's URL](#the-pages-url)).

Otherwise the editor tells you which of the two is missing. The optional **Privacy
link** (an https or http address, up to 500 characters) is shown under the visitors'
form, for example your privacy policy.

Turning subscriptions off hides the form and stops all e-mail, but keeps the
subscribers; turn them on again and they are still there.

### What visitors do

1. A visitor enters an e-mail address in the form at the bottom of the page.
2. They always see the same answer, "Check your inbox", whether the address is new, still
   waiting or already subscribed. The form never reveals who is subscribed.
3. Pulsix sends a confirmation e-mail. Its link works for 48 hours; the visitor opens it
   and confirms with a button, once. An address that is not confirmed within 48 hours is
   deleted.
4. Subscribing again later sends a fresh link and ends the old one, but no more than one
   confirmation e-mail every 10 minutes for the same address.

Only confirmed addresses receive updates. Each visitor address and each e-mail address can
subscribe only a few times an hour; further tries get the same answer and send nothing.

### What subscribers receive

Plain-text e-mails in the page's language, from the installation's sender address, with
a link to the page. They contain only what the page shows publicly.

| When | E-mail |
|---|---|
| An incident on the page is opened, gets an update or is resolved | One e-mail per update. Several updates to the same incident within about a minute arrive as one |
| Maintenance appears on the page (up to 14 days ahead) | An announcement |
| The public title, text or times of that maintenance change | A "changed" e-mail |
| A one-off maintenance window starts | A "started" e-mail |

A **repeating** maintenance window sends one announcement when it first appears on the
page and one e-mail when its text or schedule changes. It sends nothing at each start.

Nothing from before the page could send is mailed. Switching subscriptions on,
publishing the page again or adding an incident to the page sends nothing about what has
already happened; only later updates are mailed, and only to people who had confirmed by
then. Maintenance the page already listed at that moment is not announced again. A
subscriber gets at most one e-mail per event.

### Unsubscribing

Every e-mail about an incident or maintenance carries an unsubscribe link. The visitor
opens it and confirms with a button, and the address is deleted. Mail programs that
support it also offer a one-click unsubscribe next to the message. Everyone can always
unsubscribe, however many people do so at once, and the answer is the same for a link
that no longer matches anyone. Opening a link without pressing the button changes
nothing, so mail scanners cannot subscribe or unsubscribe anyone.

### Counts and the subscriber list

The editor shows how many subscribers are confirmed and how many are waiting for
confirmation. Operators and above also see the list of addresses, newest first (up to
1 000), and can **Remove** one; that address then receives nothing more from the page.
Viewers see the counts only.

### Where addresses appear

E-mail addresses are personal data. They are shown only in that list, to operators and
above. They are not in the activity log, which records only counts and that a subscriber
was removed, and they are not in the installation's logs. They are included in backups.
Plan for this when you write your privacy policy and link it from the page.

## Deleting a page

Deleting a page removes its components, its history and its maintenance
announcements. The maintenance windows and incidents themselves stay; an incident that
appeared only on that page is then listed as *On no page*.

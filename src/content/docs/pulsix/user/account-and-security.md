---
title: Account and security
description: Your settings area, appearance, passwords, authenticator apps, passkeys, recovery codes, locking and renewing your session, and personal and organization API tokens.
sidebar:
  order: 9
---

## Your settings

*My account* in the account menu (at the bottom of the sidebar) opens your personal
pages. The left sidebar switches to *← Back to <organization>*, which returns to the
organization you came from, then your name and role, and the pages *Security*,
*Appearance*, *Notifications*, *Profile*, *API tokens* and *My activity*. They belong to you, not to an
organization, and they look the same in every organization. The organization's and the
instance's settings have a sidebar of their own, see [Settings](/pulsix/user/team-and-roles/#settings).
The top bar with the bell, and the version at the foot of the sidebar, are there too, and
the pages follow your colour mode, light or dark. The breadcrumb reads, for example,
*My account > Notifications*.
Your pages open even while you belong to no organization yet; the sidebar then has no
way back to an organization.

- **Security:** password, second factor, passkeys, recovery codes and the lock PIN,
  described below.
- **Appearance:** see [Appearance](#appearance).
- **Profile:** your name, e-mail address and organizations, read only, with your roles as
  badges; an administrator changes your name and e-mail address.
- **API tokens:** your personal tokens, see [Personal tokens](#personal-tokens).
- **My activity:** everything you did, across every organization you belong to, with
  the time, the organization, the action and the object. It is a list like any other;
  see [Working with lists](/pulsix/user/working-with-lists/).

Instance administrators create organizations from the organization switcher in the
organization's sidebar; the settings area has no switcher.

### How settings are saved

Settings pages are one column of cards, and every card saves the same way:

- A **switch** applies as soon as you flip it.
- A **form** saves with the *Save* button at the bottom of its card. *Save* is active
  only after you changed something; *Discard* undoes your changes. If you leave a page
  with unsaved changes, Pulsix asks first.
- A **bigger step** opens a dialog instead of growing the page: changing the password,
  setting up the authenticator app, regenerating recovery codes, adding a passkey and
  setting or changing the lock PIN.

## Notifications

Next to what your organization sends to its channels, Pulsix can tell **you** about
what concerns you. *Notifications* in your settings lists the events:

| Event | Offered when |
|---|---|
| Run request waiting for your approval | you may approve runs |
| Device waiting for approval | you may [approve devices](/pulsix/user/access-groups/#the-permissions) |
| Alert opened or worse — critical | you can see alerts |
| Alert opened or worse — warning | you can see alerts |
| Host or agent unreachable | you can see alerts |
| Alert resolved | you can see alerts; only for alerts you were told about |
| Run failed | you can see runs |
| Your run request was decided | you can see runs |

The events are the rows of a table, with a column per way of telling you: *In app* (the
bell), *E-mail* and *Browser*. For
each you choose *On*, *Off* or *Inherit* — for all your organizations, for one
organization, or (alerts only) for one monitoring group of it; choose the group in the
select above the table, where *Whole organization* can be picked again after a group.
Under each choice the table shows what is
in effect and where it comes from: the installation's default and your organization's
[notification defaults](/pulsix/user/team-and-roles/#settings), or your own setting. When a host is in several monitoring groups you set
something for, the group with the highest priority decides; if two such groups have the
same priority and disagree, you are notified.

Out of the box, run requests, devices, critical alerts, *Run failed* and *Your run request
was decided* are on in the app (*Run failed* only for members who can see runs; its browser and e-mail columns are off);
everything else is off, and e-mail is off, until you or your organization turn it on. To stop hearing about failed runs, set
*Run failed* to *Off*; an *Off* default set by an administrator still applies unless you
choose otherwise. *Your run request was decided* is off for e-mail and for browsers.

*Your run request was decided* tells you, when you asked for a run or for a retry of
failed hosts, that someone else approved or rejected the request.

They arrive in the **bell** at the top: it shows how many unread notifications you have
in the organization you are in, and a small dot when other organizations have unread
ones (listed in its panel under *Unread in other organizations*). The panel is titled
*Notifications* and links to your notification *Settings*; it says *Nothing new here.*
when there is nothing to read. Opening one marks it read and takes you to it; *Mark all
read* clears the organization's list. Several notifications of one kind within a minute
are grouped ("37 critical alerts") and the group opens to its entries. Notifications are
kept for 30 days.

### Live updates

You do not have to reload for any of this. The bell and its counts update by
themselves, and so does the first page of the **Runs** and **Run requests** lists in
their default order. On any other page or sort order of those lists, a **Runs changed –
Refresh** or **Run requests changed – Refresh** button appears when something changed;
it reloads the list when you choose.

A new notification also shows briefly as a message in the tab you have open. Several
within a few seconds are combined into one message, such as "3 new notifications".
Turning off a notification's *In app* setting stops this message as well.

- A muted alert — snoozed, silenced or in a maintenance window — does not notify you;
  if it opens or gets worse while muted, you are told once the mute ends.
- Once an alert is acknowledged you hear nothing more about it until it gets worse than
  the acknowledgement covered, or resolves. If you were told about an alert, you hear
  that it resolved even while it is muted.
- You never hear about waiting run requests you asked for yourself, nor about your own decisions, and only about organizations and things
  you can still see. Leaving an organization removes its notifications and your
  settings there.

**E-mail** goes to your account's address. Each mail has a short line (for example
"Critical: cpu on web-1 · Acme"), the organization, a link to the matching page and a link
back to these settings — never measured values, error details, output or secrets — in
your language. When many things happen at once you get one summary mail, at most one a
minute per organization and kind of event. If the installation has no outgoing mail, the
column says so and cannot be turned on; you can still turn e-mail off. *Recent e-mails*
lists your last 50 with time, subject and status: *Sending*, *Sent*, *Failed* (after
retries for about two and a half hours), *Not sent* (you can no longer see what it was
about, or you turned it off meanwhile).

**Browser notifications** reach you even when no Pulsix tab is open. In the *Browser
notifications* card, *Turn on for this browser* asks the browser for permission; the
card lists your browsers with when each was added and last received something, and
*Remove*. *Send a test notification* sends to all of them. Once a browser is on, it
gets run requests and devices waiting for approval and critical alerts; everything else
stays off until you turn it on in the *Browser* column. A notification names the
organization, the host or cluster and the check and opens Pulsix when clicked — never
values, reasons or output. *Recent browser notifications* lists what was sent.

- They work only when Pulsix is opened over HTTPS. On iPhone and iPad, only when Pulsix
  was added to the home screen (*Share → Add to Home Screen*) and is opened from there.
- If the browser blocks notifications for the site, allow them in its site settings first.
- If the card says *This server cannot reach the browsers' push services*, an
  administrator has to allow the server outgoing internet access to them.
- Signing out stops notifications to that browser; changing your password stops them in
  your other browsers; an administrator deactivating your account or resetting your
  password stops them everywhere. If someone else turns them on in the same browser, it
  becomes theirs. A browser that has not opened Pulsix for 30 days is removed.

## Appearance

*Settings → Appearance* sets how Pulsix and its lists look. Everything on it is saved with
your account, so it follows you to every browser and device.

- **Colour mode:** *Light*, *Dark* or *System*. *Dark* is the default until you choose.
  *System* follows the setting of your device and changes with it. The account menu at
  the foot of the sidebar offers the same choice; it is the same saved setting. The card carries a
  *Preview* badge: light mode is new, and pages that have not been redesigned yet may
  still show colours meant for dark mode. If your saved settings cannot be loaded, the
  card says so and the mode cannot be changed until you reload the page.
- **Density:** *Comfortable*, *Standard* or *Compact*, three cards (without a preview);
  it changes the row height and the type size of every list.
- **Page size:** how many rows a list shows per page (10, 25, 50 or 100).
- **Language:** see [Language](#language).
- **Saved column choices:** every list with the columns you chose, for example *2 of 9
  columns*, and a *Reset* that brings back its default columns. A list you never changed
  reads *Standard*. *Reset* leaves the host list's grouping by zone as it is; a list
  whose only saved choice is its grouping shows no *Reset*.

A list uses the columns you saved as they are. If a later version adds a column to a
list you already customized, you add it yourself through *Columns* or *Reset*.

## Password

A password has at least 12 characters.

To change yours, open *Settings → Security* and use the *Password* card: enter your
current password and the new one twice. If you have not confirmed your second factor
in the last few minutes, Pulsix asks for a code first (*Confirm it is you*), so a
screen left unattended is not enough to change the password. Changing the password
signs you out of every other session; the one you are using stays.

### Forgot your password

Use *Forgot password?* on the sign-in page.

- **When the installation sends e-mail**, enter your e-mail address and Pulsix sends
  you a link to choose a new password. The page always answers the same way,
  whether or not an account exists for that address, so it cannot be used to find
  out who has an account. A link is only sent to an account that has a confirmed
  second factor, an authenticator app or a passkey; for any other account the page
  answers the same way and no e-mail is sent, so ask an instance administrator
  instead (see below). The link works once and for 60 minutes; asking for a new
  link makes the older ones stop working. Your current password keeps working until
  you use the link. After too many requests from one place the page says *too many
  attempts*; wait a few minutes and try again.
- **When it does not**, the page says so and asks you to contact an instance
  administrator, who can set a temporary password for you.
- **When your account has no second factor**, for example because an administrator
  reset it or you never set one up, *Forgot password?* sends nothing. Ask an
  instance administrator for a reset link or a temporary password. The reason is
  that a link to an account without a second factor would let whoever can read the
  mailbox set a password and add their own second factor before you do.

On the page the link opens, enter the new password twice. Setting it ends every
session of your account and does **not** sign you in: go to the sign-in page and
sign in with the new password and your second factor. A link that has expired or
was already used shows one message and a way to request a new link.

### Temporary password

If an administrator set a temporary password for you, sign in with it as usual and
confirm your second factor. Pulsix then shows *Choose a new password* and nothing
else: enter the temporary password and a new password of your own, which must be
different from the temporary one. Afterwards you continue into the app. Until you
have done this, every other page leads back to this screen, also when you sign in
with a passkey. Like the other pages without the app navigation (the second-factor setup and the
offer to set a lock PIN), it has a bar with the logo and *Sign out* at the top, which
leaves without changing anything. Fields are locked while the change is saved, also in
the password dialog under *Settings → Security*.

A temporary password works for 24 hours. Once it has expired, signing in with it
fails just like a wrong password, so ask an instance administrator for a new one.
If you are already signed in when it expires, for example with a passkey, or are
still on *Choose a new password*, that screen says the temporary password has
expired.

While a temporary password is waiting to be replaced, *Forgot password?* sends you
no link: an administrator sets a temporary password when someone else may be using
your account, and a link must not undo that. Reset links sent to you before stop
working as well.

### A reset never skips the second factor

Neither a reset link nor a temporary password replaces your second factor: after
either, you sign in with the new password **and** your authenticator app, a recovery
code or a passkey. If you lost your second factor as well, see below.

## Second factor

Every account needs at least one second factor. Under *Settings → Security*:

- **Authenticator app**: scan the QR code with any TOTP app, or copy the secret with its
  copy button, enter the code in six boxes and select *Confirm*, and store the eight
  recovery codes shown once (they have a copy button too). Setting it up, like
  regenerating the recovery codes, happens in a dialog; the codes stay on screen until you
  select *I have saved these*.
- **Passkeys**: register a passkey (platform authenticator, security key or password
  manager), in a dialog that cannot be closed while the browser's prompt is open. Passkeys
  log you in without a password and count as a completed second
  factor. You can register several and name them.

Changing your sign-in methods asks you to confirm it is you first, with a code from your
second factor (or, on a demo instance, your password), also on the administrators' pages.
Regenerating the recovery codes asks the same when needed; the question stays open while
the new codes are made, and if it fails, the message says that your current codes still
work.

If your account had only a password, its first second factor **revokes your API tokens**.
A warning says so: in the recovery-codes dialog after an authenticator app, and, after a
passkey, in the passkey dialog, which then stays open until you select *Done*.

At sign-in the code is entered in six boxes (an authenticator app's autofill fills them
at once) and sent with *Verify* or *Enter*; it is not sent by the sixth digit, and an
incomplete code is refused with *Enter all 6 digits.* After a refused code the boxes
are cleared and focused again. The recovery code and passkey options work as before.

Lost your authenticator? Use a recovery code at the second-factor prompt, then
re-enrol. Without recovery codes an instance administrator has to reset your second
factor; at your next sign-in you enter your password and set up a new one before you
can do anything else.

After five wrong codes in a row (authenticator or recovery codes count alike) your
account's second factor is locked for a minute; every further wrong code doubles the
wait, up to one hour. While it is locked even the right code is refused, and the
sign-in page asks you to wait. The first correct code afterwards resets the count.
Signing in with a passkey is not affected.

If an administrator resets your second factor while you are setting one up, the setup
fails with *login required*: the reset ended your session. Sign in again, and then set
up the new second factor.

## Language

The *Language* card on *Settings → Appearance* sets the language of the interface for
your account. The choices are *Instance default* (the language the administrators
chose for the installation), *English* and *Deutsch*. The choice is stored with your
account, so it follows you to every browser and device, and it applies as soon as
you select it, and the cursor stays where it was. Dates and numbers are formatted the way
that language expects.

Messages that come from the server, such as error texts, e-mails and webhook
notifications, and this documentation are in English whatever you choose. The
exception are the e-mails about your own account (a password reset link, and the
notices when an administrator changed your password or second factor or deactivated
your account), which are written in the language your account uses.

## Sessions

Sessions last 12 hours. *Log out* in the account menu ends the session you are
using. Changing your password ends all of them except the one you are using; a reset
link or a temporary password ends all of them. To end every session of an account at
once, ask an instance administrator (*End all sessions* on the account).

### Lock PIN

A lock PIN lets you lock your session when you step away. A new PIN is exactly 4 digits,
entered in four boxes; avoid 1234 or 0000. Right
after you sign in for the first time, Pulsix offers to set one (*Set a lock PIN*). If
your account existed before lock PINs were introduced, you see the offer once, the next
time you open Pulsix. *Skip* leaves it for later; the offer only comes back after an
administrator resets your second factor. You can set, change or remove the PIN at any
time in the *Lock PIN* card under *Settings → Security*, in a dialog.
Setting a PIN takes two rows of boxes, *New PIN* and *Repeat PIN*. There is no button to
press: when the second row matches the first, the PIN is saved. If it does not match, the
second row clears and says so. Changing or removing it asks for your second factor first, the same way changing the
password does.

A PIN set under an earlier version of Pulsix may be longer than 4 digits. It keeps
working, and the *Lock PIN* card marks it *Older PIN* with a prompt to set a new 4-digit
one.

If an administrator resets your second factor, your lock PIN is removed with it.
Pulsix offers to set a new one after your next sign-in, or you set one under
*Settings → Security*.

### Locking your session

Select the lock icon (*Lock session*) at the top of the page. If you have no PIN yet,
Pulsix asks you to set one first, entering it twice (*New PIN* and *Repeat PIN*), and
then locks the session.

A locked session shows only *Session locked* and the four PIN boxes; the page you
were on is not displayed behind it. The lock belongs to the session, not to the
browser tab: reloading the page, or opening Pulsix in another tab of the same
browser, shows the lock screen as well. Until it is unlocked, a locked session can
only unlock, sign out and show which account it belongs to; Pulsix refuses everything
else, including API requests made with that session.

- **Unlock** with the PIN. The session unlocks as soon as you enter the fourth digit;
  there is no *Unlock* button. A wrong PIN clears the boxes and is shown at the field with
  the attempts left; the field does not shake. If your PIN is an older one with more than 4 digits, the lock screen shows a
  single field with an *Unlock* button instead, and a note that you can set a new 4-digit
  PIN under *Settings → Security*.
- After **five wrong PINs in a row** the session ends. Pulsix takes you to the
  sign-in page, which says so in a notice above the button; sign in again with your password and second factor.
- **Sign out** on the lock screen ends the session without unlocking it.
- A locked session still ends at its normal 12-hour end. After that, the PIN no
  longer helps: Pulsix takes you to the sign-in page, and you sign in again with your
  password and second factor. The same happens if the session was ended in another
  way while it was locked, for example by signing out in another tab.

### When your session is about to end

Five minutes before the session ends, a dialog (*Your session is about to end*)
counts down the time left. To stay signed in without losing what you have open, enter
your password and a code from your authenticator app (or a recovery code) and select
*Renew session*, or use a passkey. The session then lasts another 12 hours; the page
stays as it is. Renewing replaces the session, so any other copy of the old session
stops working.

*Later* (or Escape) closes the dialog and leaves a strip across the full width under the
top bar with the time left and a *Renew* button, so you can finish what you are doing
first. When the time runs out and the session has not been renewed, Pulsix asks you to
sign in again, see below.

### When your session has ended

When the session ends, Pulsix no longer sends you to the sign-in page. A dialog says
*Your session has expired. Sign in again.* (or *Your session has ended. Sign in again
to continue.* when it ended another way, for example by an administrator or from another
browser) and asks you to sign in again in place: with your password and a code from your
authenticator app, or with a passkey.

- The page behind the dialog is hidden until you have signed in, so nothing on it can be
  read from an unattended screen. It is not closed: what you had typed and not saved is
  still there once you sign in as the same account.
- **Sign out** in the dialog signs you out and takes you to the sign-in page.
- If a different account signs in, Pulsix does not return to the old page. It opens
  that account's start page instead.

### When Pulsix has been updated

If an administrator updates Pulsix while one of your tabs stays open, the tab
notices within a few minutes, or when you return to it, and shows *Pulsix was updated
to vX* with a link to the release notes. *Reload* loads the new version. *Later*
turns the message into a strip across the full width under the top bar with a *Reload* button, so it never
covers what you are working on; it stays until you reload. Until you do, parts of the
page may no longer match the server.

The notice about demo mode (the second factor is optional on that instance) appears as a
strip in the same place.

## API tokens

There are two kinds, and both are used as `Authorization: Bearer <token>`. See the
[API reference](/pulsix/reference/api/).

- **Organization tokens** belong to one organization. An owner or admin creates them under
  *Settings → Organization → API tokens* with a name, a maximum role and an optional
  expiry. The token value is shown once.
- **Personal tokens** belong to you and can work in several organizations; see below.

A token cannot create credentials of its own: creating tokens, creating worker and
agent enrollment tokens, inviting members, changing a member's role and removing a
member all need you signed in, whatever the token's role. A token can still list members and pending invitations.

## Personal tokens

*Settings → API tokens* lists your own tokens. *Create token* asks for:

- a **name** and the **kind**: an *API token* for scripts, which can do everything its
  role allows, or an *Assistant token* for an AI assistant (see
  [Assistant tokens](#assistant-tokens)). The kind cannot be changed later;
- the **organizations** the token works in: tick each one and choose the highest role
  the token may have there. You can offer a role up to your own, never more, and the
  token always works with the lower of its cap and your current role. If you are later
  demoted, the token follows; if you leave an organization, its grant disappears;
- an optional **expiry date**; leave it empty for a token that never expires.

The token value, which starts with `pxp_`, is shown once, with a copy button, and only
*Done* closes it; copy it first. The kind is chosen on two cards and the expiry with a date
picker. The list is a table, newest first, showing each token with its organizations (for
example `acme: Operator`), when it was last used, when it expires and when it was created.
Search and filters sit in a bar above it with their active filters and *Reset*; a *Columns*
menu, the page size and the row menu (also on right click) work as on other lists, see
[Working with lists](/pulsix/user/working-with-lists/#columns). With no tokens, or none
matching, the list says so.

Use *…* → *Edit* to change the name, the organizations and their roles or the expiry,
and *Revoke…* to end the token in every organization at once (it asks first). You can have 50 tokens, and a
token can hold grants in 50 organizations.

Permissions you hold on top of your role in an organization, personally or through an
[access group](/pulsix/user/access-groups/), go with a personal **API token** whose role
there is your own: with *Run templates* such a token runs the templates you may run. A
token limited to a lower role carries none, and organization tokens never do. A personal
**assistant token** never runs anything: with *Run templates* it can hold the area *Jobs:
request runs*, which is then offered when you create or edit it, and asks for runs of the
templates your permission covers (see [Through the
assistant](/pulsix/user/access-groups/#through-the-assistant)). Only personal assistant
tokens ask for runs through a permission.

A request outside the grants is refused. A personal token that has no grant in an
organization gets `403` with *token is scoped to another organization*, the same answer
for an organization it never had and one it lost.

### What organizations can do about them

- **The switch.** Owners and admins turn *Allow personal tokens* on or off under
  *Settings → Organization → General*. It is on by default. While it is off, personal
  tokens are refused in that organization with *personal tokens are turned off for this
  organization*, and nobody can add the organization to a token or raise a role there.
  Existing grants stay and show *Turned off*; they work again when the switch is turned
  back on, and the owner can still lower or remove them.
- **The list.** *Settings → Organization → API tokens* also lists the members' personal
  tokens that hold a grant there, with the owner in an *Owner* column and a *Personal*
  tag. An administrator cannot create or widen a personal token, only end it.
- **Revoke for this organization.** The row menu's *Revoke for this organization…*
  ends the token's grant there and **blocks the person** in this organization. The
  entry reads *Blocked*, and every other personal token of the same person that has a
  grant there reads *Blocked (person)* and is refused as well. The owner cannot add the
  organization to a token again; the block holds even after the token is revoked.
  Tokens in other organizations are not affected.
- **Unblock.** *Unblock…* on any entry of the blocked person lifts the block for the
  person, and the owner can add the organization again. Only owners and admins can
  do this, and only from a signed-in browser session.

### Assistant tokens

An assistant token works only through the assistant access of an organization, for the
areas ticked when it is created, and never above the role of its grant. Assistant access
has to be on in the organization (*Settings → Organization → General*), and the
assistant's tool list follows the effective role: tools the role cannot use are not
offered. Runs an assistant requests still need a person's approval.

A personal assistant token connects to **one address per organization**:
`https://<your pulsix>/api/mcp/o/<organization>`, where `<organization>` is the slug. The
same token can be registered once per organization. The plain `/api/mcp` address works
for an organization's own tokens, and for a personal token only while it holds exactly
one grant. Grants in organizations where personal tokens are switched off count for that,
so such a token can answer `400` (*valid for several organizations*) at `/api/mcp`
until you use the address with the organization. The other answers:

| Answer | Meaning |
|---|---|
| `400` | the personal token has several grants; use `/api/mcp/o/<organization>` |
| `403` *token is scoped to another organization* | no grant in that organization, or it is blocked |
| `403` *personal tokens are turned off for this organization* | the organization's switch is off |
| `403` *assistant access is turned off for this organization* | the organization's assistant access is off |
| `404` | the organization does not exist |

The next section sets an assistant token up in Claude Code with the connect script.

### Connect an assistant

The connect script `assistant-mcp.sh` registers your Pulsix as an assistant server in
Claude Code, one server per Pulsix address and organization. It stores the token for
you and makes Claude Code send it on every connection, so the token never appears in a
command line, in your shell history or in the Claude Code configuration.

**You need**

- macOS or Linux, and Claude Code installed.
- An assistant token (see [Assistant tokens](#assistant-tokens)).
- *Assistant access* switched on in the organization (*Settings → Organization →
  General*).

**The click guide.** Right after you create an assistant token, the dialog shows the
steps below under the token, each command with its own copy button. Later, open the
token's row menu and choose *Connect an assistant…* to see the same guide again. It then
does not show the token: paste the one you saved when you created it, or create a new
token.

**Step by step**

1. **Download the script** from your Pulsix:

   ```
   mkdir -p ~/.local/bin && curl -fsSL https://<your pulsix>/assistant-mcp.sh -o ~/.local/bin/assistant-mcp.sh && chmod +x ~/.local/bin/assistant-mcp.sh
   ```

2. **Register the server.** Pick a name of lowercase letters, digits and `-`:

   ```
   ~/.local/bin/assistant-mcp.sh add <name> https://<your pulsix> [--org <slug>]
   ```

   An organization's own token needs no `--org`. A personal token needs one `add` per
   organization, each under its own name with `--org <slug>`:

   ```
   assistant-mcp.sh add prod-acme https://pulsix.example.com --org acme
   assistant-mcp.sh add prod-beta https://pulsix.example.com --org beta
   ```

   Run it in a terminal window. The script asks for the token at a hidden prompt: paste
   the token and press Return. On macOS the keychain asks twice.

3. **Check the connection:**

   ```
   assistant-mcp.sh check <name>
   ```

   The script asks the address whether it accepts the token and explains a refusal
   (see the table above for what the answers mean).

4. Start a new Claude Code session and run `/mcp`. The server is listed as
   `pulsix-<name>`.

**Other commands**

| Command | What it does |
|---|---|
| `assistant-mcp.sh token <name>` | replaces the stored token, for example after you rotated it in Pulsix; Claude Code uses it on its next connection |
| `assistant-mcp.sh check <name>` | tests the stored token against the address |
| `assistant-mcp.sh list` | shows the servers set up on this computer with their addresses |
| `assistant-mcp.sh remove <name>` | removes the server from Claude Code and deletes the stored token and helper; revoke the token in Pulsix as well |

**Where things are kept.** The server is named `pulsix-<name>` and registered for your
user in Claude Code. The token is kept in a macOS keychain item (`pulsix-assistant-<name>`),
or, where there is no keychain, in `~/.config/pulsix/<name>.token` with mode 600. The same
folder holds a small helper that Claude Code runs to read the token (it contains no
secret) and the address. Set `PULSIX_MCP_DIR` to use another folder instead of
`~/.config/pulsix`, or `PULSIX_MCP_STORE=file` to use the token file on macOS as well.

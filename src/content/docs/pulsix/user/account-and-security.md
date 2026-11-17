---
title: Account and security
description: Passwords, forgotten passwords, authenticator apps, passkeys, recovery codes, locking and renewing your session, and API tokens.
sidebar:
  order: 9
---

## Password

A password has at least 12 characters.

To change yours, open *Account → Security* and use the *Password* card: enter your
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
was already used says so and offers to request a new one.

### Temporary password

If an administrator set a temporary password for you, sign in with it as usual and
confirm your second factor. Pulsix then shows *Choose a new password* and nothing
else: enter the temporary password and a new password of your own, which must be
different from the temporary one. Afterwards you continue into the app. Until you
have done this, every other page leads back to this screen, also when you sign in
with a passkey. *Sign out* on that screen leaves without changing anything.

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

Every account needs at least one second factor. Under *Account → Security*:

- **Authenticator app**: scan the QR code with any TOTP app, confirm with a code,
  and store the eight recovery codes shown once.
- **Passkeys**: register a passkey (platform authenticator, security key or password
  manager). Passkeys log you in without a password and count as a completed second
  factor. You can register several and name them.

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

The *Language* card on *Account → Security* sets the language of the interface for
your account. The choices are *Instance default* (the language the administrators
chose for the installation), *English* and *Deutsch*. The choice is stored with your
account, so it follows you to every browser and device, and it applies as soon as
you select it. Dates and numbers are formatted the way that language expects.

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

A lock PIN lets you lock your session when you step away. It is 4 to 8 digits. Right
after you sign in for the first time, Pulsix offers to set one (*Set a lock PIN*). If
your account existed before lock PINs were introduced, you see the offer once, the next
time you open Pulsix. *Skip* leaves it for later; the offer only comes back after an
administrator resets your second factor. You can set, change or remove the PIN at any
time in the *Lock PIN* card under *Account → Security*.
Changing or removing it asks for your second factor first, the same way changing the
password does.

If an administrator resets your second factor, your lock PIN is removed with it.
Pulsix offers to set a new one after your next sign-in, or you set one under
*Account → Security*.

### Locking your session

Select the lock icon (*Lock session*) at the top of the page. If you have no PIN yet,
Pulsix asks you to set one first (*Set PIN and lock*) and then locks the session.

A locked session shows only *Session locked* and a field for the PIN; the page you
were on is not displayed behind it. The lock belongs to the session, not to the
browser tab: reloading the page, or opening Pulsix in another tab of the same
browser, shows the lock screen as well. Until it is unlocked, a locked session can
only unlock, sign out and show which account it belongs to; Pulsix refuses everything
else, including API requests made with that session.

- **Unlock** with the PIN. A wrong PIN says how many attempts are left.
- After **five wrong PINs in a row** the session ends. Pulsix takes you to the
  sign-in page and says so; sign in again with your password and second factor.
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

*Later* (or Escape) closes the dialog and leaves a strip below the top bar with
the time left and a *Renew* button, so you can finish what you are doing first. When
the time runs out and the session has not been renewed, Pulsix takes you to the
sign-in page and says that your session has expired.

### When Pulsix has been updated

If an administrator updates Pulsix while one of your tabs stays open, the tab
notices within a few minutes, or when you return to it, and shows *Pulsix was updated
to vX* with a link to the release notes. *Reload* loads the new version. *Later*
turns the message into a strip below the top bar with a *Reload* button, so it never
covers what you are working on; it stays until you reload. Until you do, parts of the
page may no longer match the server.

## API tokens

Tokens are created per organization under *Settings → Organization → API tokens* with a name, a
maximum role and an optional expiry. The token value is shown once. Use it as
`Authorization: Bearer <token>`. See the [API reference](/pulsix/reference/api/).

A token cannot create credentials of its own: creating tokens, creating worker and
agent enrollment tokens, inviting members, changing a member's role and removing a
member all need you signed in, whatever the token's role. A token can still list members and pending invitations.

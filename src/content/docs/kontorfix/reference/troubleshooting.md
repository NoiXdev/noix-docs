---
title: Troubleshooting
description: What the messages mean when a package does not sync, a token or API key is refused, an upload fails or mail does not arrive.
sidebar:
  order: 3
---

Kontorfix shows its messages in German or, for some client errors, in English. Each one is quoted here as shown, with an English gloss for the German ones. A dash means Kontorfix sends no message of its own.

## A package does not sync

A failed sync shows *Fehlgeschlagen* (failed) and its error on the dashboard, in the package list and on the package page. The package keeps serving the versions it has. How retries work and the most common causes are in [Sync states and failures](/kontorfix/guide/packages/#sync-states-and-failures).

### When checking a repository

*Prüfen* (check), when you add a Git package, answers with one of these:

| Message | What to do |
|---|---|
| *Zugriff verweigert — Repository privat? Für SSH einen Deploy-Key hinterlegen.* (access denied: is the repository private? For SSH, set up a deploy key) | Turn on the private repository switch and give a token with read access, see [Private Git repositories](/kontorfix/guide/packages/#private-git-repositories). For an `ssh://` address, the server needs a deploy key. |
| *Repository nicht gefunden.* (repository not found) | Check the address, and that the token may read this repository. |
| *Repository nicht erreichbar.* (repository not reachable) | The host cannot be resolved or does not answer. Check the address, and the server's network and DNS. |
| *Repository konnte nicht gelesen werden.* (repository could not be read) | Any other Git error. The operator finds the details in the `app` container's log. |

### During a sync

| Message | Cause |
|---|---|
| `git clone failed: …` or `git fetch failed: …` | Git's own error follows. An authentication error after it used to work usually means the stored token expired or was revoked. |
| *Repository-URL abgelehnt: der Host konnte nicht als öffentliche Adresse bestätigt werden.* (repository address refused: the host could not be confirmed as a public address) | The Git host is on a private network. The operator names it in `KONTORFIX_VCS_ALLOWED_HOSTS`, see [Environment variables](/kontorfix/reference/environment-variables/#packages-and-git). |
| *Repository-URL abgelehnt: nur https/ssh sind als Git-Transport erlaubt.* (repository address refused: only https/ssh are allowed) | Use an `https://` or `ssh://` address. |
| *Ein anderer Vorgang synchronisiert gerade den Git-Mirror dieses Pakets.* (another process is syncing this package's Git mirror right now) | Two syncs of the same package met. Kontorfix retries on its own. If it stays, sync again once the running one has finished. |

If no sync runs at all, not even the hourly one, check that the `worker` and `scheduler` containers run, and look at *Queue* on the [status page](/kontorfix/admin/operations/#status-page) and at the [job queue](/kontorfix/admin/operations/#job-queue).

## A registry token is refused

Composer, npm, pip and Docker show the status code from Kontorfix. The pages for [Composer](/kontorfix/portal/composer/#when-it-fails), [npm](/kontorfix/portal/npm/#when-it-fails), [pip](/kontorfix/portal/pip/#when-it-fails) and [Docker](/kontorfix/portal/docker/#when-it-fails) cover the client side.

| Status | Message | Meaning |
|---|---|---|
| `401` | `Authentication required for this registry.` | No token arrived, or Kontorfix does not accept it: wrong, copied incompletely, expired or revoked. A personal token also stops working when its owner loses access to the organization. Create a new token. |
| `403` | *Dieses Token gilt nur für eine einzelne Registry — für die organisationsweite Quelle wird ein organisationsweites Token benötigt.* (this token is valid for one registry only; the organization-wide address needs an organization-wide token) | The token belongs to one registry, but the address is the organization-wide one. Use an organization-wide token, or the registry's own address. |
| `403` | *Kein Zugriff auf diese Organisation.* (no access to this organization) | The token belongs to another organization. |
| `404` | — | On one registry's address, a valid token that is not valid for this registry gets `404`, not `403`. The same goes for a package you may not see, and for a package type the operator has turned off. |

A registry token never works for the REST API, and an API key never works for installing. See [Tokens and API keys](/kontorfix/guide/tokens-and-api-keys/).

## Publishing is refused

| Status | Message | Meaning |
|---|---|---|
| `403` | — | The token has only the right *Lesen* (read), or it belongs to another organization or to another registry. Publishing needs *Veröffentlichen* (publish) and a token for this registry or for its whole organization. |
| `404` | `Unknown project for this registry.` (pip), — (npm) | The package does not exist in this registry. An admin creates it first with *Publish (Push)*. |
| `409` | `This package mirrors a git repository or a foreign registry and cannot be published to.` | The package is synced from Git or another registry, so uploads are refused. pip says *project* and *uploaded*. |
| `409` | `Version already exists.` (npm), `This distribution file already exists.` (pip) | A published version cannot be replaced. Raise the version number. |
| `400` | `Missing distribution file.` | pip: the file did not arrive. An upload larger than about 80 MiB ends this way. |
| `413` | — | The request is larger than 256 MiB. Docker pushes are not affected. |

### Docker push and pull

Docker shows Kontorfix's message after the code:

| Code | Message | Meaning |
|---|---|---|
| `UNAUTHORIZED` | *Anmeldung erforderlich.* (sign-in required) | Run `docker login` with a valid token. |
| `DENIED` | *Dieses Token darf hier nicht schreiben.* (this token may not write here) | The token cannot push to this registry. It needs *Veröffentlichen*. |
| `NAME_UNKNOWN` | *Das Repository … gibt es in dieser Registry nicht.* (this repository does not exist in this registry) | Check the image name. A token that is not valid for this registry gets the same answer. On a push, the longer message also says that creating repositories by push is turned off. An admin creates the repository first, or turns on [Docker push](/kontorfix/admin/configuration/system/#docker-push). |
| `DENIED` | *Dieses Image wird nicht ausgeliefert: …* (this image is not delivered) | The vulnerability scanner blocks the image because of the named vulnerability. Rebuild it on an updated base image. |

## REST API errors

| Status | Message | Meaning |
|---|---|---|
| `401` | *Ungültiger oder fehlender API-Key.* (invalid or missing API key) | No key sent, a wrong, expired or revoked key, or a registry token (`kfx_`) instead of an API key (`kfxapi_`). |
| `403` | *Dieser API-Key hat nur Leserechte.* (this API key may only read) | A change with a `read` key. Use a `write` key. |
| `403` | — | The account behind the key may not do this. See [Who may call what](/kontorfix/reference/rest-api/#who-may-call-what). |
| `429` | *Zu viele Anfragen.* (too many requests) | More than 120 requests a minute with one key. Wait for the seconds in `Retry-After`. |

## Mail does not arrive

- **The mail page shows *Es werden keine E-Mails versendet*** (no mail is being sent): the driver is *Log*, which only writes mail to the log. Choose SMTP or Postal, see [Mail](/kontorfix/admin/configuration/mail/).
- **Send a test mail first.** Under *Testmail* (test mail), *Testmail senden* (send test mail) answers *Testmail an … versendet.* (test mail sent to …) or shows the error that sending ran into. See [Test mail](/kontorfix/admin/configuration/mail/#test-mail).
- **The test mail arrives, failure notifications do not:** check that the organization has recipients, that its *Ausfall-Digest* (failure digest) is not *Aus* (off), and that the `worker` and `scheduler` containers run. See [Notifications](/kontorfix/guide/webhooks-and-notifications/#notifications).

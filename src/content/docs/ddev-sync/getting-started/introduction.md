---
title: Introduction
description: What ddev-sync does, what it refuses to do, and how far along it is.
sidebar:
  order: 1
---

ddev-sync pulls a project's production database, files and setup commands into a local DDEV environment — and leaves the production data behind while doing it.

It replaces the sequence most teams otherwise repeat by hand: dump the remote database over SSH, import it locally, rsync the uploads, point the local app at the local database, anonymise what came across, and run the framework's own post-import commands. What those commands are is decided by a **profile** per project type, so the tool knows that TYPO3 wants `vendor/bin/typo3 cache:flush` where Laravel wants `php artisan optimize:clear`.

## Status

**ddev-sync is not yet installable as a DDEV add-on.** The engine, the profiles and the container image exist and are tested; the packaging that turns them into a `ddev sync` command is still being built. Until that lands, you can run it from a checkout — see [Your first sync](/ddev-sync/guide/first-sync/) — but there is no one-line install yet.

## What it syncs

| Step | What happens |
|---|---|
| `db` | `mysqldump` over SSH, streamed straight into the local database — no dump file left on the remote |
| `files` | `rsync` of the paths the profile declares: uploads, `fileadmin`, `storage/app/public` |
| `s3` | `rclone` between two S3 endpoints, for projects whose media lives in a bucket |
| `sanitize` | Truncates sessions and queues, anonymises user tables, resets passwords, creates a local admin |
| `setup` | The framework's own commands: `composer install`, migrations, cache rebuilds |

Steps are selected with `--steps`; `db`, `files` and `sanitize` are the default when you are asked interactively. `setup` is deliberately not a default, because it runs `composer install` and frontend builds that can take minutes.

## What it will not do

**Nothing is ever pushed.** The remote is only ever read — there is no direction of this tool that writes to production, by design and not by configuration.

## Why sanitising is the point

A production database on a laptop is the problem ddev-sync exists to solve, not a side effect it tolerates. The `sanitize` step is what makes a copy safe to work with: it empties session and queue tables, rewrites user email addresses to unreachable ones, replaces password hashes with a value nothing can authenticate against, and creates a local administrator you can actually log in with.

Those rules are declared per project type, and a rule that has never been run against a real installation can silently do nothing — a table that does not exist under that name, or a command that was never a command. Which rules have actually been exercised against a real installation, and which have not, is recorded per variant in the project's `profiles/VERIFIED.md`. [The profiles reference](/ddev-sync/reference/profiles/) summarises it.

## Which projects it covers

Profiles ship for **TYPO3** (9 through 13), **Laravel**, **Symfony**, **WordPress**, **Drupal** and **Shopware 6**, plus a `generic` fallback for DDEV project types with no dedicated profile. Optional **features** add work on top when they detect something — a frontend build when `package.json` has a `build` script, Horizon's queue handling on a Laravel project that uses it.

## What it is built on

The sync runs against DDEV's own containers and reaches the remote over your existing SSH agent — the same keys `ddev auth ssh` already knows. There is no account to create, no credentials stored by the tool itself, and no telemetry.

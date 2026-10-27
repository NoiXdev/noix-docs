---
title: Deployer
description: Let a project's Deployer setup state the connection instead of repeating host, user and path in the target.
sidebar:
  order: 2
---

If the project is deployed with [Deployer](https://deployer.org), its `deploy.php` or `deploy.yaml` already knows the host, user, port and deploy path. Instead of copying them into a target, you can have ddev-sync read them.

## The deployer block

```yaml
targets:
  production:
    deployer:
      host: web01.example   # Deployer's alias; omit if there is only one
    stage: production
```

`deployer.host` is the host's **alias as Deployer declares it**. From it ddev-sync takes the hostname, user, port, deploy path and layout. A Deployer layout (a `current` directory next to `shared`) becomes `layout: deployer` automatically.

Beside a `deployer:` block, setting any of `host`, `ssh_alias`, `user`, `port`, `path` or `layout` is an error. `stage` is still required, because Deployer has no such concept. `deployer:` cannot be combined with `provider: docker`.

## How the connection is read

ddev-sync runs `dep config --format=json` **in the project's web container**, at the project root. It tries `vendor/bin/dep` first and then a `dep` on the container's `PATH`.

:::caution
`dep config` loads and evaluates your `deploy.php`. That happens on every run that uses such a target, including `--dry-run`. If your recipe does something with side effects when it is loaded, a dry run will do it too.
:::

Consequences:

- **The project must be running**, because the command runs in the web container.
- **Deployer must be installed in the project.** If neither `vendor/bin/dep` nor `dep` runs, ddev-sync stops and suggests `ddev composer require --dev deployer/deployer`.
- The command runs once per invocation, even when several targets ask for different aliases.
- If a host's `deploy_path` or `remote_user` is missing from Deployer's output, ddev-sync stops and says which one. An unset port means 22.

## Several hosts

Deployer often declares more than one host (production, staging). With a single host you may leave `deployer.host` out. With several, leaving it out is an error that lists the aliases Deployer declares. Name the one you want, once per target:

```yaml
targets:
  production:
    deployer: { host: web01.example }
    stage: production
  staging:
    deployer: { host: staging.example }
    stage: staging
```

An alias Deployer does not know is an error that lists the ones it does.

## In ddev sync init

When the project has a `deploy.php` or `deploy.yaml`, [`ddev sync init`](/ddev-sync/getting-started/first-sync/) offers "Read it from Deployer" next to entering the connection by hand. With several hosts it lets you choose one.

If `composer.json` requires `deployer/deployer` but `vendor/` is not there yet, `init` offers to run `composer install --no-scripts` in the web container for you. Declining ends the wizard with the reason and writes nothing.

## When not to use it

Reading the connection from a recipe makes the sync depend on the recipe loading cleanly on your machine, and on the web container being up. If your `deploy.php` needs credentials or tooling that DDEV does not have, enter the connection by hand with `layout: deployer` instead; the result is the same and nothing is evaluated.

## Next

[Syncing](/ddev-sync/guide/syncing/) covers what a run does once the target resolves.

---
title: nodejs
description: The nodejs role installs one Node.js major series from NodeSource and pins global npm packages to exact versions; another installed series is refused.
sidebar:
  order: 22
---

The `nodejs` role installs the `nodejs` package of one major series from the [NodeSource](https://github.com/nodesource/distributions) apt repository and, if you list them, global npm packages at exact versions. A run with nothing to do changes nothing.

## What it does

1. Checks the variables and reads the installed `nodejs` package. If it is of another series, the run stops before any change.
2. Adds the NodeSource key (checked against `nodejs_apt_key_fingerprint`; any other key is removed and the run fails) and the repository of the series, and pins `nodejs` to the series and Ubuntu's `nodejs` out (`/etc/apt/preferences.d/nodesource`).
3. Installs `nodejs` (it brings `npm`).
4. Installs each package of `nodejs_npm_packages` globally at its exact version.

## Key variables

| Variable | Default | Meaning |
|---|---|---|
| `nodejs_version` | `"24"` | Major series, a number in quotes. |
| `nodejs_npm_packages` | `[]` | Global npm packages: `name` and `version`, both required. The version is exact (`x.y.z`); a range or a tag such as `latest` is refused. |
| `nodejs_apt_url` | `https://deb.nodesource.com/node_<version>.x` | Repository of the series. |
| `nodejs_apt_suite` | `nodistro` | Suite of the repository. |
| `nodejs_apt_key_url`, `nodejs_apt_key_fingerprint` | NodeSource's key | Where the key comes from and the fingerprint it must carry. |

All variables: [nodejs in the reference](/infra-collection/reference/variables/#nodejs).

```yaml
- hosts: app
  become: true
  roles:
    - role: noixdev.infra.nodejs
      vars:
        nodejs_version: "24"
        nodejs_npm_packages:
          - name: semver
            version: 7.7.2
```

## Another series is a separate step

The role never replaces a series. If a `nodejs` of another major is installed (Ubuntu's own package, or another NodeSource series), the run fails before it changes anything:

```
nodejs: installed nodejs 22.22.1+dfsg+~cs22.19.15-1ubuntu1 is series 22, nodejs_version is 24; a series change is a separate, deliberate step
```

Changing the series is your decision: remove the installed package yourself (and check what depends on it), then run the role. A patch update within the series comes from normal apt upgrades.

## Gotchas

- **Ubuntu's Node.js is not adopted.** Neither 24.04 (18.x) nor 26.04 (22.x) ships the pinned series, so a host that has the distro package is refused until you remove it.
- **Ubuntu's Node.js is never installed.** The pin gives Ubuntu's `nodejs` priority -1. A run that cannot reach NodeSource (its package lists missing) fails at the install instead of installing the distro's package, and the next run refreshes the lists.
- **npm versions are exact.** Changing the version of a listed package installs the new one; a package that leaves the list stays installed.

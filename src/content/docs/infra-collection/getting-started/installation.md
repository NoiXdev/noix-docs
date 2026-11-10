---
title: Installation
description: Install the noixdev.infra collection from its Git repository with ansible-galaxy and a requirements.yml, and pin it to a release tag.
sidebar:
  order: 2
---

The collection is installed from its Git repository. It is not published on Ansible Galaxy.

## From a requirements file

Create a `requirements.yml` next to your playbooks:

```yaml
collections:
  - name: https://github.com/NoiXdev/ansible-collection-infra.git
    type: git
    version: v0.2.0
```

Install it:

```bash
ansible-galaxy collection install -r requirements.yml
```

`ansible-galaxy` also installs the collections `noixdev.infra` depends on (`community.docker`, `ansible.posix` and `community.general`). Afterwards the roles are available under the fully qualified names `noixdev.infra.base`, `noixdev.infra.docker` and so on.

## Pin a version

The `version` field takes a Git tag, a branch or a commit. Use a release tag such as `v0.2.0` in anything you rely on. A branch name like `main` moves with every commit, so two runs a week apart can behave differently.

To move to a new release, change the tag, read the [changelog](/infra-collection/reference/changelog/), and run the install again with `--force`:

```bash
ansible-galaxy collection install -r requirements.yml --force
```

Without `--force` an already installed collection is left as it is.

## A single command

For a quick try without a requirements file:

```bash
ansible-galaxy collection install git+https://github.com/NoiXdev/ansible-collection-infra.git,v0.2.0
```

## Check the install

```bash
ansible-galaxy collection list noixdev.infra
```

The output shows the installed version. Inspect a role's variables with `ansible-doc`:

```bash
ansible-doc -t role noixdev.infra.base
```

## Private mirror or offline control node

Clone the repository, check out the tag, and install from the directory:

```bash
git clone --branch v0.2.0 https://github.com/NoiXdev/ansible-collection-infra.git
ansible-galaxy collection install ./ansible-collection-infra
```

## Next step

[Write your first playbook](/infra-collection/getting-started/first-playbook/).

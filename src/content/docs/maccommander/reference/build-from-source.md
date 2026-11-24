---
title: Build from source
description: Build MacCommander, run its tests and assemble the app bundle with the scripts in the repository.
sidebar:
  order: 5
---

MacCommander is a Swift package without an Xcode project. Swift 6 and the Command Line Tools are enough.

```bash
git clone https://github.com/NoiXdev/mac-commander.git
cd mac-commander
```

## Test

```bash
scripts/test.sh
```

The Keychain tests write to your real Keychain, so they only run when you ask for them:

```bash
MC_KEYCHAIN_TESTS=1 scripts/test.sh
```

## Build the app

```bash
scripts/build-app.sh --open     # builds build/MacCommander.app and opens it
scripts/build-app.sh -c release # release build
```

## Signing and notarizing

`scripts/build-app.sh` signs ad hoc unless you name a signing identity:

| Variable | Effect |
|---|---|
| `MC_SIGN_IDENTITY` | Signs the app with this identity instead of ad hoc. |
| `MC_NOTARY_PROFILE` | Notarizes a release build with this `notarytool` keychain profile. |

## Contributing

Bugs and requests go through [the issue forms](https://github.com/NoiXdev/mac-commander/issues/new/choose). Please leave passwords and share addresses with credentials out of them. For a security problem, don't open an issue; write to **security@noix.dev** instead.

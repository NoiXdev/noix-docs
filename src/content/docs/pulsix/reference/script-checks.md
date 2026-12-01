---
title: Script checks
description: Run a command of your own on a host as a check, in the Nagios plugin format or as JSON.
sidebar:
  order: 2.5
---

The `script` check runs a program you provide on the host and reads its result, so an
existing check script, such as a Nagios plugin, keeps working. You list the programs in
the host's [`agent.yaml`](/pulsix/reference/agent-configuration/#commands-your-own-programs)
and give each one a name. A check refers to the names, never to the command itself. The
manager can therefore choose **which** of your commands runs, but nothing it sends can
change **what** runs.

It needs an agent that knows the check; see [Updating the agent first](#updating-the-agent-first).

## Setting it up

1. On the host, write the command into `agent.yaml` (the file is root-only, see [the
   configuration file](/pulsix/reference/agent-configuration/#the-configuration-file-agentyaml)):

   ```yaml
   commands:
     disk-root:
       - /usr/lib/nagios/plugins/check_disk
       - -w
       - 20%
       - -c
       - 10%
       - -p
       - /
   ```

2. Add a `script` check to the host or a monitoring group and put `disk-root` in its
   **commands** list.

The agent re-reads the file every minute, so a new command is available without a restart.

| Parameter | Values | Default |
|---|---|---|
| **commands** | The names of 1 to 32 commands from `agent.yaml`, one per line | required |
| **format** | `nagios` or `json`: how the output of every command in this check is read | `nagios` |
| **timeout_seconds** | 1 to 60 | 10 |
| **args** | Values for the placeholders of commands written with `run` and `args`, one `command:placeholder=value` per line, for example `tcp-port:port=5432` | none |

A check has one format and one timeout for all of its commands. Give a command that
speaks another format, or is slow, a check of its own: add several `script` checks under
different keys, for example a slow one on a longer interval. At most four commands of one
check run at the same time. A name the host does not have in `agent.yaml` shows the
reading `unknown` with the text `command "<name>" is not defined on this host`.

Values in **args** only work for [commands that take
values](/pulsix/reference/agent-configuration/#commands-that-take-values). The host
checks each value against its own rule; a value it refuses, a missing value without a
default, or a value for a command without placeholders shows the command as `unknown`,
naming the placeholder but never the value. A value refused by the path safety check
reads `argument "<name>" was refused by the file check`, without saying why. A host
still on an older agent ignores **args** for a command written as a plain list.

## Readings

Every command is an item of the check, named as in `agent.yaml`.

| Reading | Reported per | Meaning |
|---|---|---|
| `script.status` | command | `ok`, `warn`, `crit` or `unknown` |
| `script.output` | command | The message: the first line of the output, or the JSON `message`. Cleaned of control characters and cut at 512 bytes; `(no output)` when there is none |
| `script.exit_code` | command | The exit code, only when the program exited by itself (not after a timeout or a kill) |
| `script.duration_seconds` | command | How long the run took |
| `script.value` | command and label | A number the script reported, as item `<command>:<label>`, for example `disk-root:/` |

`script.status` and `script.output` are words and have no graph; the other readings are
numbers.

## The Nagios format

The exit code decides: 0 is `ok`, 1 is `warn`, 2 is `crit`. 3, any other code, a program
that was killed and a timeout are `unknown`.

The message is the first line of the output, up to the first `|`. Performance data is read
from the first line after the `|`, and from the lines after the first one (the "long
output" part) after the first `|` among them, to the end of the output; the text before
that `|` is long output and is not read. Each `'label'=value[unit];warn;crit;min;max`
becomes a `script.value`. The warn, crit, min and max parts are ignored; judging a value is
the job of a [rule](#judging-the-result).

| Unit in the performance data | Reported as |
|---|---|
| `s`, `ms`, `us` | seconds |
| `%` | percent, as given |
| `B`, `KB`, `kB`, `KiB`, `MB`, `MiB`, `GB`, `GiB`, `TB`, `TiB` | bytes (1024 per step) |
| `c` and no unit | as given |
| anything else | as given, unscaled |

At most 64 values are taken from one command; the rest are dropped.

## The JSON format

The program prints one JSON document:

```json
{
  "status": "warn",
  "message": "queue is growing",
  "metrics": { "queue_length": 1342, "oldest_job_seconds": 95 }
}
```

- `status` is required: `ok`, `warn`, `crit` or `unknown`.
- `message` is optional text, `metrics` an optional object of numbers. Each metric becomes
  a `script.value` item `<command>:<name>`. Beyond 64 metrics the rest are dropped.
- Other keys are ignored.
- Invalid JSON, a missing or unknown `status`, a metric that is not a number, a field of
  the wrong type, or output over 64 KiB give `unknown` with a fixed reason as the message.
- The exit code is reported but does not decide the status.
- A leading byte-order mark is accepted, which Windows PowerShell 5.1 writes.

A small script:

```sh
#!/bin/sh
n=$(ls /var/spool/jobs | wc -l)
if [ "$n" -gt 1000 ]; then s=crit; elif [ "$n" -gt 200 ]; then s=warn; else s=ok; fi
printf '{"status":"%s","message":"%s jobs waiting","metrics":{"jobs":%s}}\n' "$s" "$n" "$n"
```

Save it, for example, as `/opt/pulsix/jobs.sh`, owned by root and mode `0755`
(see [Which programs are allowed](#which-programs-are-allowed)), then:

```yaml
commands:
  jobs:
    - /opt/pulsix/jobs.sh
```

Use it in a check with **format** `json`.

### Windows

The program needs a file name extension (`.exe`, `.cmd`, ...), so a PowerShell script is
started through `powershell.exe`:

```yaml
commands:
  jobs:
    - C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe
    - -NoProfile
    - -File
    - C:\Program Files\Pulsix\scripts\jobs.ps1
```

The script is checked as well as the program (next section), so keep it in a folder that
only administrators can change, such as `C:\Program Files\Pulsix\scripts`.

A `.cmd` or `.bat` program is run by `cmd.exe`, which also interprets `&`, `|` and
`%VARIABLE%` in its arguments. Prefer an `.exe`, or a PowerShell script started with
`powershell.exe -NoProfile -File` as above.

## Which programs are allowed

The agent runs commands as the account it runs under, which is root or SYSTEM, so it
refuses a program somebody else could have replaced. This is checked before **every** run.

- The agent follows the path from the root one folder at a time, links included, and
  checks **every folder on the way**: the folders the path names, the folders where links
  on the way lie and the folders those links lead through. Then it checks the file.
- The command runs exactly as written in `agent.yaml`. A program or script reached
  through a link keeps the name it was given (`$0`), so a link such as `/bin/sh` works as
  usual.
- A link in a folder another account can change is refused, even when it leads to a
  system file: that account could point it somewhere else before the run.
- The program must be a regular, executable file.
- **Linux and macOS:** the file must be owned by root and not writable by group or
  others, and so must every folder on its way. A folder that is writable by everyone is
  refused even with the sticky bit, as `/tmp` has.
- **Windows:** the owner must be SYSTEM, Administrators or TrustedInstaller. No other
  account may have a write right on the file or its folder. The other folders on the way
  must not let other accounts delete, rename or change permissions, and a link or junction
  on the way must belong to one of those three owners and be changeable by nobody else.
- Unix permission lists (ACLs) are not read: only owner and mode bits count. An ACL that
  grants write access is not seen.

**The same check applies to every argument that is an absolute path to an existing file.**
That covers the script you hand to an interpreter, as in `/usr/bin/python3 /opt/check.py`
or `powershell.exe -File C:\...\x.ps1`, and on Windows the `\x` and `C:x` forms too. It
also means that a command which gets a data file as an argument is refused when someone
else owns the file. `/var/log/syslog` belongs to `syslog` on Ubuntu, so
`check_log /var/log/syslog` is refused. The way around it is a small wrapper owned by
root that makes that call itself, and the command names the wrapper.

- Only an absolute path given as an entry of its own is checked. A path inside an option
  such as `--file=/opt/check.py`, a relative path and the files inside a folder named as an
  argument are not, so give a script as its own entry with its absolute path.
- An absolute path is refused when someone else can change a folder on its way, even when
  the file does not exist yet: it could appear there before the run. A path to something
  that is not a file, such as a device or `/dev/stderr`, is passed as it is when the
  folders on its way pass. A link that leads to nothing counts as a missing file where it
  leads.
- A folder given as an argument must itself be one only administrators can change, since
  a program may run what it holds. `-p /tmp` or a user's home folder is refused; give a
  folder owned by root, such as `/` or the mount point itself.
- On Linux, files and folders on a file system that a user can mount (FUSE) are refused.
  On macOS such file systems are not recognised. Network file systems such as NFS report
  owners the agent cannot verify, so keep scripts on local disks.
- On Windows, a path with a name that ends in a dot or a space is refused, and a path
  that goes on below a file cannot be checked. A stream such as `C:\data\x.txt:extra` is
  checked as the file it belongs to.
- On Windows, network paths (`\\server\share\...`) are refused, as the program and as an
  argument. So are paths in device form, such as `\\?\C:\...`, `\\?\UNC\...` or
  `\\?\HarddiskVolume1\...`: write the plain path instead.
- On Windows, an argument that starts with `\` or `/`, such as `/api/health`, is read as a
  path on the system drive and checked like one, so it can refuse the command. Pass such a
  value in a form that is not a path from the drive's root, or make the call from a script.
- A path with more than 40 links on its way, or a loop of links, cannot be checked and
  stops the command. On Windows so does a path through a folder where another volume is
  mounted: name the file by that volume's drive letter instead. A path on a mapped network
  drive is refused like a network path.

When the agent runs as root, it also checks what a script would start:

- The interpreter on the script's first line (`#!/bin/bash`, `#!/usr/bin/env python3`)
  must pass the same test as the script. With `#!/usr/bin/env <name>`, the program `env`
  would find is checked; `env` options such as `-S` and a `PATH=` setting are refused.
- The search path a script gets keeps only folders that only root can change. On a Mac
  it is only `/usr/bin:/bin:/usr/sbin:/sbin`, the folders macOS itself protects.
- What a script's own lines start is up to you: call other programs by absolute paths in
  system locations.

A refused command shows `unknown` with the reason, for example that a folder is writable
by others. Some systems refuse the standard locations until you change them:

- Some Debian systems, where `/usr/local` is `root:staff` with mode 2775: keep scripts
  under `/opt` or `/usr/lib` instead, or tighten the folder.
- NixOS, where `/nix/store` is writable by a group.
- Homebrew on an Intel Mac, where `/usr/local` belongs to the user.
- Windows, a script directly under `C:\`, where all users can write until you tighten the
  folder's permissions.

## Environment and no shell

The command is started directly, **without a shell**. Pipes, wildcards, redirections and
`$VARIABLES` in `agent.yaml` are not interpreted; put them into a script.

The program gets a fresh environment, not the agent's. The agent's token and secrets are
not in it.

| System | Variables |
|---|---|
| Linux and macOS | `PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin`, `LANG=C`, `LC_ALL=C` |
| Windows | `SystemRoot`, `windir`, `SystemDrive`, `ComSpec`, `PATHEXT`, `TEMP`, `TMP` and a `PATH` of System32, Windows and the Windows PowerShell folder |

The working directory is `/` (the system drive's root on Windows). A script that needs a
password reads it from a file of its own.

### The agent's restrictions on Linux

On Linux the agent runs as a service with restrictions, and a script inherits them:

- The system is read-only, home directories are not visible, and `/tmp` is private to the
  agent.
- Only `/etc/pulsix` can be written.
- Setuid programs and `sudo` do not work.
- Only local sockets, IPv4, IPv6 and network-interface queries are allowed.

A check that needs more, such as one that writes elsewhere or switches users, does not fit
here.

## Timeouts and processes

When the timeout passes, the agent ends the program **and everything it started**, and the
reading is `unknown` with `timed out after <N>s`. A process the script left running is ended
when the command ends, so a background child does not keep the check waiting.

The timeout also covers checking the files before the run. If that takes too long, for
example on a network folder that does not answer, the reading is `unknown` with
`checking the files took longer than <N>s`.

If a command's earlier run, or the check of its files, could not be stopped, it reports
`unknown` with `an earlier run of this command has not exited yet` until it is gone,
rather than piling up further runs.

Only the first 64 KiB of the output (standard output) is read. Error output is discarded.

## Judging the result

New and existing organizations get two rules, which you can edit or delete:

| Rule | When | Severity |
|---|---|---|
| Script reports critical | `script.status` is `crit` | critical |
| Script reports warning | `script.status` is `warn` or `unknown` | warning |

Existing organizations receive them with an upgrade, unless a rule of the same name is
already there.

A number the script reports is judged by a rule on `script.value`, scoped to the item
`<command>:<label>`. For example, a rule on `script.value` for item `jobs:jobs` above 500
warns before the script's own thresholds do. See [Rules and
states](/pulsix/user/rules-and-states/) and [Items and decisions](/pulsix/user/items/).

## Updating the agent first

An agent from before this version does not know `commands:` and **refuses the whole
`agent.yaml`** when it finds the key, which also drops its secrets. Update the agent on a
host before you add `commands:` to its file. An older agent also skips a `script` check,
warns on every configuration push and shows no readings until it is updated.

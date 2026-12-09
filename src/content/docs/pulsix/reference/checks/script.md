---
title: Script check
description: The script check runs a program of your own on the host and reads its result in the Nagios plugin format or as JSON.
sidebar:
  label: Script
  order: 60
---

The script check runs a program you provide on the host and reads its result, so an
existing check script, such as a Nagios plugin, keeps working. Its plugin is `script`,
and it runs on the host's own agent. It is **not** set up for new organizations, but
its two [default rules](#default-rules) are. In the check form's plugin picker it is
called *Custom script*.

You list the programs in the host's
[`agent.yaml`](/pulsix/reference/agent-configuration/#commands-your-own-programs) and give
each one a name. A check refers to the names, never to the command itself. The Pulsix
server can therefore choose **which** of your commands runs, but nothing it sends can
change **what** runs.

It needs an agent that knows the check; see [Updating the agent first](#updating-the-agent-first).

## When to use it

- To keep using existing check scripts, such as Nagios plugins, without rewriting them.
- To check something no other plugin covers: a queue length, the age of a backup, a
  licence's expiry date.
- To pass a value per check, such as a port or a file, to a command whose definition on
  the host allows it (see [args](#args)).

The program runs as the agent's account, root or SYSTEM, so the agent refuses a program
somebody else could have replaced (see [Which programs are
allowed](#which-programs-are-allowed)). On Linux it inherits the agent's
[restrictions](#the-agents-restrictions-on-linux): a check that needs to write outside
`/etc/pulsix` or to switch users does not fit here.

## Platforms

| System | What differs |
|---|---|
| Linux | The program and every folder on its way must belong to root. The program inherits the agent's [restrictions](#the-agents-restrictions-on-linux) |
| macOS | The program and every folder on its way must belong to root. The search path is only the folders macOS itself protects |
| Windows | The program needs a file name extension. Its owner must be SYSTEM, Administrators or TrustedInstaller |

The details are in [Which programs are allowed](#which-programs-are-allowed) and
[Environment and no shell](#environment-and-no-shell).

### Windows programs

The program needs a file name extension (`.exe`, `.cmd`, ...); without one the reading
is `unknown` with "the program's name has no extension". A PowerShell script is
therefore started through `powershell.exe`:

```yaml
commands:
  jobs:
    - C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe
    - -NoProfile
    - -File
    - C:\Program Files\Pulsix\scripts\jobs.ps1
```

The script is checked as well as the program, so keep it in a folder that only
administrators can change, such as `C:\Program Files\Pulsix\scripts`.

A `.cmd` or `.bat` program is run by `cmd.exe`, which also interprets `&`, `|` and
`%VARIABLE%` in its arguments. Prefer an `.exe`, or a PowerShell script started with
`powershell.exe -NoProfile -File` as above. Which values a batch file accepts, and how it
should read them, is in
[`agent.yaml`](/pulsix/reference/agent-configuration/#commands-that-take-values).

## Configuration

The fields every check has (key, interval from 10 seconds to 24 hours, binding,
enabled) are described in [How checks work](/pulsix/reference/checks/how-checks-work/#check-definitions).

### Parameters

| Parameter | Field in the check form | Type | Default | Allowed values |
|---|---|---|---|---|
| `commands` | Commands (one per line) | list (one entry per line) | required | 1 to 32 command names from the host's `agent.yaml`, each 1 to 64 letters, digits, `_`, `.` or `-` |
| `args` | Values for placeholders (one per line, command:placeholder=value) | list (one entry per line) | none | At most 64 entries of at most 640 bytes, each `command:placeholder=value`, for example `tcp-port:port=5432`. See [args](#args) |
| `format` | Output format | choice | `nagios` | `nagios` (*Nagios plugin (exit code and perfdata)*) or `json` (*JSON (status, message, metrics)*) |
| `timeout_seconds` | Timeout (seconds) | number | 10 | 1 to 60 |

#### commands

The names of the commands to run, as defined under `commands:` in the host's
`agent.yaml`. Every command is an item of the check, named as in `agent.yaml`. A name the
host does not define shows the reading `unknown` with the text `command "<name>" is not
defined on this host`; when the file itself is missing or refused, the reason follows in
brackets. A name listed twice runs once.

At most four commands of one check run at the same time.

#### format and timeout_seconds

A check has one format and one timeout for all of its commands. Give a command that
speaks another format, or is slow, a check of its own: add several `script` checks under
different keys, for example a slow one on a longer interval. The formats are described
under [The Nagios format](#the-nagios-format) and [The JSON format](#the-json-format),
the timeout under [Timeouts and processes](#timeouts-and-processes).

#### args

Values in **args** only work for [commands that take
values](/pulsix/reference/agent-configuration/#commands-that-take-values), which the host
defines with `run` and `args` in its `agent.yaml`. Each entry is
`command:placeholder=value`:

- the command must be one the check lists in **commands**;
- the placeholder is a lowercase letter followed by up to 31 lowercase letters, digits
  or `_`, and may be set only once per command, with at most 16 values per command;
- the value is 1 to 512 bytes, without control, format or separator characters.

The Pulsix server checks only this shape. The host checks each value against its own
rule before anything runs, and passes it to the program as one argument, exactly as
written and never through a shell. A placeholder left out uses the host's default. A
value the host refuses, a missing value without a default, or a value for a command
without placeholders shows the command as `unknown`, naming the placeholder but never
the value (see [Errors](#errors)). A host still on an older agent ignores **args** for a
command written as a plain list.

### In the web interface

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

   The agent re-reads the file every minute, so a new command is available without a
   restart.

2. Under **Checks → New check**, add a check for the host or a monitoring group:

   - **Plugin:** *Custom script*
   - **Key:** `script`
   - **Commands:** `disk-root`
   - **Output format:** *Nagios plugin (exit code and perfdata)*
   - **Timeout (seconds):** `10`

### In agent.yaml

A command that only this host has can come with its own check, in the same file:

```yaml
commands:
  jobs: [/opt/pulsix/jobs.sh]
  tcp-port:
    run: [/usr/lib/nagios/plugins/check_tcp, -H, 127.0.0.1, -p, "{port}"]
    args:
      port: {min: 1, max: 65535}
checks:
  local-jobs:
    plugin: script
    interval_seconds: 300
    params:
      commands: [jobs]
      format: json
      timeout_seconds: 30
  local-pg-port:
    plugin: script
    params:
      commands: [tcp-port]
      args: ["tcp-port:port=5432"]
```

The rules for checks on the host are in [Agent
configuration](/pulsix/reference/agent-configuration/#checks-defined-on-the-host).

## Readings

| Reading | Item | Unit / kind | Meaning |
|---|---|---|---|
| `script.status` | each command | word: `ok`, `warn`, `crit` or `unknown` | The command's verdict |
| `script.output` | each command | word | The message: the first line of the output, or the JSON `message`; for a command that could not run, the reason |
| `script.exit_code` | each command | number | The exit code, only when the program exited by itself (not after a timeout or a kill) |
| `script.duration_seconds` | each command | seconds | How long the run took; also reported after a timeout |
| `script.value` | `<command>:<label>`, for example `disk-root:/` | number | A number the command reported, one item per label |

- `script.status` and `script.output` are words and have no graph; the other readings
  are numbers.
- The message is cleaned before it is reported: invalid text is replaced, a tab becomes
  a space, other control characters and line breaks are removed, and it is cut at 512
  bytes. An empty message reads `(no output)`.
- At most 64 values are taken from one command; the rest are dropped. A label that
  repeats keeps its first value, and a label whose item would be longer than 512 bytes
  is left out.
- A leading byte-order mark, which Windows PowerShell 5.1 writes, is dropped in either
  format.

## The Nagios format

The exit code decides: 0 is `ok`, 1 is `warn`, 2 is `crit`. 3, any other code, a program
that was killed and a timeout are `unknown`.

The message is the first line of the output, up to the first `|`. Performance data is read
from the first line after the `|`, and from the lines after the first one (the "long
output" part) after the first `|` among them, to the end of the output; the text before
that `|` is long output and is not read. Each `'label'=value[unit];warn;crit;min;max`
becomes a `script.value`. A label may be in single quotes, with `''` for a quote inside
it. The warn, crit, min and max parts are ignored; judging a value is the job of a
[rule](#default-rules). An entry that cannot be read is skipped.

| Unit in the performance data | Reported as |
|---|---|
| `s`, `ms`, `us` | seconds |
| `%` | percent, as given |
| `B`, `KB`, `kB`, `KiB`, `MB`, `MiB`, `GB`, `GiB`, `TB`, `TiB` | bytes (1024 per step) |
| `c` and no unit | as given |
| anything else | as given, unscaled |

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
  a `script.value` item `<command>:<name>`. Beyond 64 metrics the rest are dropped, but
  every metric must still be a number.
- Other keys are ignored.
- Invalid JSON, a missing or unknown `status`, a metric that is not a number, a field of
  the wrong type, or output over 64 KiB give `unknown` with a fixed reason as the message
  (see [Errors](#errors)).
- The exit code is reported but does not decide the status.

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

## Which programs are allowed

The agent runs commands as the account it runs under, which is root or SYSTEM, so it
refuses a program somebody else could have replaced. This is checked before **every** run.

- The program must be written as an absolute path.
- The agent follows the path from the root one folder at a time, links included, and
  checks **every folder on the way**: the folders the path names, the folders where links
  on the way lie and the folders those links lead through. Then it checks the file.
- The command runs exactly as written in `agent.yaml`. A program or script reached
  through a link keeps the name it was given (`$0`), so a link such as `/bin/sh` works as
  usual.
- A link in a folder another account can change is refused, even when it leads to a
  system file: that account could point it somewhere else before the run.
- The program must be a regular file, and executable, or it cannot start.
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
- Files and folders on a file system that a user mounted are refused: on Linux any FUSE
  file system, on macOS any file system mounted by an account other than root (a disk
  image or network share a user mounted). Network file systems that root mounted, such
  as NFS, report owners the agent cannot verify, so keep scripts on local disks.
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
  must be an absolute path and pass the same test as the script, and so must its own
  interpreter, up to four deep. With `#!/usr/bin/env <name>`, the program `env` would
  find on the search path is checked; `env` options such as `-S` and a `PATH=` setting
  are refused.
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
| Linux | `PATH` of `/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin`, without the folders that someone other than root can change or that do not exist; `LANG=C`, `LC_ALL=C` |
| macOS | `PATH=/usr/bin:/bin:/usr/sbin:/sbin` (as far as those pass the same test), `LANG=C`, `LC_ALL=C` |
| Windows | `SystemRoot`, `windir`, `SystemDrive`, `ComSpec`, `PATHEXT`, `TEMP`, `TMP` and a `PATH` of System32, Windows and the Windows PowerShell folder |

On Linux and macOS this is the search path of an agent running as root, as it does by
default; an agent running under another account gives the whole Linux list above.

The working directory is `/` (the system drive's root on Windows). Standard input is
empty. A script that needs a password reads it from a file of its own.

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

## Default rules

New and existing organizations get two rules, which you can edit or delete:

| Rule | Condition | Severity |
|---|---|---|
| Script reports critical | `script.status` is `crit` | crit |
| Script reports warning | `script.status` is `warn` or `unknown` | warn |

Existing organizations receive them with an upgrade, unless a rule of the same name is
already there. Because `unknown` warns, a command that cannot run is seen.

A number the script reports is judged by a rule on `script.value`, scoped to the item
`<command>:<label>`. For example, a rule on `script.value` for item `jobs:jobs` above 500
warns before the script's own thresholds do. See [Rules and
states](/pulsix/user/rules-and-states/) and [Items and decisions](/pulsix/user/items/).

## Errors

Every problem with a command shows on its own readings, never as *collection failed*:
`script.status` is `unknown` and `script.output` carries one of these texts. None of them
quotes an argument other than the program or a refused path, since an argument may
hold a password.

| `script.output` | Meaning |
|---|---|
| `command "<name>" is not defined on this host` | The name is not under `commands:` in the host's `agent.yaml`. A reason in brackets says why the file has no commands at all |
| `<program>: not an absolute path` | Write the program with its full path |
| `<path>: does not exist or is not a regular file` | The program is missing, or is a folder or device |
| `<path>: <reason>` | The program, an argument or a folder on the way is refused, for example `owned by uid 1000, not by root`, `writable by group or others`, `its directory is writable by group or others`, `on a user-mountable file system`; see [Which programs are allowed](#which-programs-are-allowed) |
| `<program>: could not be checked`, `an argument could not be checked` | The check of a path failed, for example on too many links |
| `<program>: interpreter <path>: <reason>`, `<program>: env options are not followed`, `<program>: env finds no <name> on the command PATH` | The script's `#!` interpreter, or what `env` would run, did not pass |
| `this command takes no arguments on this host` | **args** gives a value to a command written as a plain list |
| `argument "<name>" is not one this command takes on this host` | **args** names a placeholder the command does not declare |
| `argument "<name>" needs a value (this host sets no default)` | A placeholder without a default got no value |
| `argument "<name>" …`, `argument "<name>" was refused by the file check` | The host's rule, or the path check, refused the value |
| `timed out after <N>s`, `checking the files took longer than <N>s` | See [Timeouts and processes](#timeouts-and-processes) |
| `an earlier run of this command has not exited yet` | A previous run could not be stopped |
| `could not start the program`, with the system's error | The program could not be started, for example because it is not executable |
| `the program's name has no extension` | Windows: see [Windows programs](#windows-programs) |
| `the program ended without an exit code` | The program was killed by a signal |
| `the check lists more than 32 commands` | Only the first 32 run |
| `JSON output: more than 64 KiB`, `JSON output: not valid JSON`, `JSON output: not a JSON object`, `JSON output: status is missing`, `JSON output: status is not one of ok, warn, crit, unknown`, `JSON output: message is not a string`, `JSON output: metrics is not an object`, `JSON output: a metric is not a finite number` | The output does not follow [the JSON format](#the-json-format) |

## Updating the agent first

An agent from before this version does not know `commands:` and **refuses the whole
`agent.yaml`** when it finds the key, which also drops its secrets. Update the agent on a
host before you add `commands:` to its file. An older agent also skips a `script` check,
warns on every configuration push and shows no readings until it is updated. See [Older
agents](/pulsix/reference/checks/how-checks-work/#older-agents).

## Examples

**A Nagios plugin.** The command `disk-root` from [In the web
interface](#in-the-web-interface), in a check with **format** `nagios`. `check_disk`
exits with 1 below 20 % free and 2 below 10 % free, so the default rules warn and go
critical without anything else to set up. Its performance data arrives as
`script.value` on item `disk-root:/`.

**A queue that grows.** The JSON script `jobs` from [The JSON format](#the-json-format),
in a check with **format** `json` and an interval of 300 seconds. Besides the script's
own verdict, a form rule on `script.value` for item `jobs:jobs` with `> 500` and severity
*warn* alerts before the script's thresholds do.

**One command, a value per check.** The command `tcp-port` from [In
agent.yaml](#in-agentyaml) takes a port. A check with **Commands** `tcp-port` and
**Values for placeholders** `tcp-port:port=5432` checks PostgreSQL's port; a second
check under another key with `tcp-port:port=6379` checks Redis's.

## Related pages

- [Agent configuration: commands](/pulsix/reference/agent-configuration/#commands-your-own-programs)
- [Agent configuration: commands that take values](/pulsix/reference/agent-configuration/#commands-that-take-values)
- [How checks work](/pulsix/reference/checks/how-checks-work/)
- [Rules and states](/pulsix/user/rules-and-states/)
- [Items and decisions](/pulsix/user/items/)
- [Service check](/pulsix/reference/checks/service/)

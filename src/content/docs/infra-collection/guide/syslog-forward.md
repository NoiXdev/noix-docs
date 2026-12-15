---
title: syslog_forward
description: The syslog_forward role forwards a host's logs to syslog receivers over UDP, TCP or TCP with TLS, with a queue on disk for each TCP receiver.
sidebar:
  order: 32.4
---

The `syslog_forward` role sends a host's logs to one or more syslog receivers. That means what the journal holds: SSH logins, sudo, the kernel and system services. rsyslog takes them from the journal, and one drop-in, `/etc/rsyslog.d/60-noixdev-forward.conf`, forwards them to every target in RFC 5424 format. The role does not know the receiver: use it with a syslog input of the [`graylog`](/infra-collection/guide/graylog/) role, or with any other syslog server.

The role installs `rsyslog` when it is missing, and `rsyslog-gnutls` when a target uses TLS. Before rsyslog restarts, it checks the whole configuration with `rsyslogd -N1`. If the check refuses the new drop-in, the previous one is put back (or the new one removed when there was none), rsyslog keeps running unchanged, and the run fails with rsyslog's error.

## Key variables

| Variable | Default | Meaning |
|---|---|---|
| `syslog_forward_targets` | `[]` | The receivers. An empty list removes the drop-in. |
| `syslog_forward_filter` | `*.*` | The rsyslog selector of what is forwarded, for example `auth,authpriv.*` for logins only. |

Each target:

| Key | Default | Meaning |
|---|---|---|
| `host` | required | Host name or address of the receiver. |
| `port` | `514` | Its port. |
| `protocol` | `tcp` | `udp` or `tcp`. |
| `tls` | `false` | TLS, TCP only. |
| `ca_file` | `""` | With TLS, the CA certificate on the host that signs the receiver's certificate; empty uses the system's CA bundle. |
| `queue_size` | `10000` | TCP only: how many messages the queue holds in memory. |
| `queue_max_disk` | `512m` | TCP only: the space the queue may take on disk beyond that, with `k`, `m` or `g`. |

See the [variable reference](/infra-collection/reference/variables/#syslog_forward) for the full list.

```yaml
- hosts: servers
  become: true
  roles:
    - role: noixdev.infra.syslog_forward
      vars:
        syslog_forward_targets:
          - { host: 10.0.0.10, port: 1514, protocol: udp }
          - { host: syslog.example.test, port: 6514, tls: true }
```

A target that is not valid (no `host`, a `protocol` other than `udp` or `tcp`, `tls`, `queue_size` or `queue_max_disk` on UDP, a `ca_file` that does not exist) is refused before anything changes.

## UDP or TCP

**UDP** sends and forgets: while the receiver is down, or a packet is lost on the way, the message is gone. It never slows the host.

**TCP** keeps a queue for each target, in memory and on disk under `/var/spool/rsyslog`. While the receiver is down, rsyslog keeps up to `queue_size` messages in memory and up to `queue_max_disk` on disk, sends them once the receiver is back and keeps them across a restart of rsyslog. Local logging never waits for the receiver: once the queue is full, new messages for that target are dropped. Leave room for `queue_max_disk` per TCP target on the filesystem of `/var/spool/rsyslog`.

## TLS

With `tls: true` the receiver's certificate must be signed by `ca_file` (or a CA of the system's bundle) and carry `host` as its name. rsyslog also sends `host` as the server name (SNI). Receivers behind a proxy that routes by server name therefore need a target given by name, not by address. The `graylog` role's TCP inputs routed through Traefik are such receivers. Put a CA of your own on the host first, readable by the `syslog` user:

```yaml
- name: Install the CA of the log server
  ansible.builtin.copy:
    src: files/logs-ca.pem
    dest: /etc/ssl/logs-ca.pem
    mode: "0644"

- name: Forward the logs
  ansible.builtin.include_role:
    name: noixdev.infra.syslog_forward
  vars:
    syslog_forward_targets:
      - { host: syslog.example.test, port: 6514, tls: true, ca_file: /etc/ssl/logs-ca.pem }
```

Through such a proxy the TCP queue covers only an outage of the proxy itself. While the proxy is up, it accepts the messages even when the receiver behind it is down, and those can be lost.

## Stopping the forwarding

Set `syslog_forward_targets: []` and run the role: it removes its drop-in and restarts rsyslog. rsyslog itself stays installed and keeps logging locally.

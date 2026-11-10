---
title: traefik
description: The traefik role runs a standalone Traefik with DNS-01 certificates and a read-only Docker socket proxy as one compose project.
sidebar:
  order: 4
---

The `traefik` role runs Traefik and a read-only Docker socket proxy as one compose project. Containers join the shared network and opt in with `traefik.enable=true`. Traefik never sees the Docker socket itself; it talks to the proxy, which allows only reads of containers and networks.

## What it does

- Creates the project directory (`traefik_dir`, `/opt/traefik`) with a `0700` `acme` directory for certificates.
- Writes the DNS provider environment to `dns.env` with mode `0600`, and never logs its contents.
- Writes the static configuration, the compose file, and the files you give in `traefik_dynamic_files` for the file provider.
- Starts the project with Docker Compose. A change of the static configuration or the DNS environment restarts Traefik.
- Creates a shared network (`proxy`, `172.31.255.0/24`) and gives Traefik a fixed address on it (`172.31.255.254`), outside the range Docker assigns from, so a backend can trust exactly that address.

Certificates come from ACME with the DNS-01 challenge, which allows wildcard certificates and needs no port open to the internet.

## Entrypoints

`traefik_entrypoints` is a list of dicts with these keys:

| Key | Meaning |
|---|---|
| `name` | Entrypoint name. |
| `port` | Container and host port. |
| `bind` | Host addresses to publish on. Empty publishes on all. |
| `protocol` | `tcp` (default) or `udp`. |
| `tls` | Terminate TLS with the certificate resolver. |
| `as_default` | Routers without an explicit entrypoint use this one. |
| `redirect_to` | Redirect HTTP on this entrypoint to another entrypoint. |

The default is `web` on port 80, redirecting to `websecure` on port 443, which terminates TLS and is the default.

## Key variables

| Variable | Default | Meaning |
|---|---|---|
| `traefik_image` | pinned `traefik` v3 tag | Traefik image. |
| `traefik_acme_email` | empty | ACME account e-mail; required when an entrypoint has `tls` on. |
| `traefik_acme_ca_server` | Let's Encrypt production | ACME directory. Use the staging directory for tests. |
| `traefik_dns_provider` | `hetzner` | lego DNS provider of the DNS-01 challenge. |
| `traefik_dns_env` | `{}` | Environment of the DNS provider, usually an API token. |
| `traefik_cert_domains` | `[]` | Certificates to request: `main` and `sans`. |
| `traefik_network` | `proxy` | Shared network name that other roles join. |
| `traefik_access_log` | `false` | Write an access log to stdout. |
| `traefik_dynamic_files` | `{}` | File-provider files, name to YAML content. |

All variables: [traefik in the reference](/infra-collection/reference/variables/#traefik).

## Example

```yaml
- hosts: edge
  become: true
  roles:
    - noixdev.infra.docker
    - role: noixdev.infra.traefik
      vars:
        traefik_acme_email: ops@example.com
        traefik_dns_provider: hetzner
        traefik_dns_env:
          HETZNER_API_TOKEN: "{{ vault_dns_token }}"
        traefik_cert_domains:
          - main: example.com
            sans: ["*.example.com"]
        traefik_dynamic_files:
          headers.yml:
            http:
              middlewares:
                secure-headers:
                  headers:
                    stsSeconds: 31536000
```

Another container uses Traefik by joining the `proxy` network and setting labels such as `traefik.enable=true` and a router rule. The [portainer](/infra-collection/guide/portainer/) and [pulsix_manager](/infra-collection/guide/pulsix-manager/) roles do this for you when you set their `*_host` variable.

## Gotchas

- **Traefik needs Docker on the host.** Apply `docker` first.
- **`traefik_acme_email` is required with TLS.** The role stops with a message when an entrypoint has `tls: true` and the e-mail is empty.
- **Pick the DNS provider and its variables together.** `traefik_dns_provider` is a lego provider code, and `traefik_dns_env` holds that provider's variable names. See the lego documentation for them. Keep the values in a vault.
- **Test with the ACME staging directory first.** Let's Encrypt rate-limits failed validations on the production directory.
- **`traefik_network_range` must not contain `traefik_address`.** The fixed address is deliberately outside the pool Docker assigns from.
- **Access logs go to stdout.** For CrowdSec to read them they must be written to a file on the host; see [crowdsec](/infra-collection/guide/crowdsec/#reading-traefik-access-logs).
- **The MTU of the compose networks is `traefik_mtu`.** Match it to `docker_mtu` on networks that need less than 1500.

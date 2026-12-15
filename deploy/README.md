# docs.noix.dev — server deployment

Single-service compose for the static documentation container. Auto-updates
are handled by the host-level **watchtower**; this stack opts in via a label.

## One-time setup

```bash
git clone https://github.com/NoiXdev/noix-docs.git
cd noix-docs/deploy
docker login harbor.cloud.noidee.dev   # if not already logged in
docker compose up -d
docker compose ps
```

## How updates flow

A push to `main` triggers GitHub Actions → builds the Docker image → pushes
`harbor.cloud.noidee.dev/noixdev/noix-docs-web:latest`. The host watchtower
polls and updates the running container within its poll window (~5 min).

## Manual operations

```bash
docker compose pull && docker compose up -d   # update now
docker compose logs --tail=200 -f             # logs
docker compose ps                             # health
docker compose restart                        # restart
```

## Edge / reverse proxy

The container binds to `127.0.0.1:8080`. Put the existing reverse proxy
(traefik/caddy/nginx) in front for TLS on `docs.noix.dev`. The in-container
nginx does not handle TLS.

# Home-server runbook

## Verify a local image

Use a modern Docker Engine with BuildKit and Compose v2 or later. Run the application checks in the README first.

```sh
pnpm build
docker build -t elfudo:local .
sh infra/smoke.sh elfudo:local
sh infra/scan.sh elfudo:local
SITE_IMAGE=elfudo:local docker compose config --quiet
```

The smoke test checks Caddy configuration, HTTP headers, a missing path and the health probe on a temporary loopback-only port. The scanner checks files for secrets and the site image for fixable high and critical vulnerabilities. Run from a clean checkout. It needs network access to download the vulnerability database. The separately pinned connector should be checked when updating its release.

## Publish a version

1. Set the GitHub Actions repository variable `SITE_URL` to the canonical production HTTPS URL when known. Leave it unset for local builds.
2. Require the Portfolio workflow on main. Protect release tags and allow the repository workflow to publish packages to GHCR. A reviewed `v*` tag triggers the release job after verification. The Portfolio workflow verifies main pushes and pull requests. The separate Pages workflow publishes main to GitHub Pages.
3. Record the multi-platform manifest digest from the job summary. Use the digest for deployment. If the package is private, authenticate Docker on the server with a read-only package credential.

## Configure the server

Use an isolated Linux host or VM. Keep administration on a private management network. Deny inbound Internet ports for this site and block connector traffic to private LAN services with host or upstream firewall rules. Allow the DNS and outbound connections required by [Cloudflare Tunnel](https://developers.cloudflare.com/tunnel/get-started/).

Place `compose.yaml` in a dedicated directory. Create a private `.env` file there with the approved manifest reference, replacing the example digest.

```dotenv
SITE_IMAGE=ghcr.io/elfudo3/portfolio@sha256:REPLACE_WITH_RELEASE_DIGEST
```

Create a remotely managed tunnel. Save its token as plain text in `secrets/tunnel_token` through a secure file transfer or password manager. Do not copy the full installation command. Protect the directory with mode 0700. For standard rootful Docker on Linux, set the token file owner to UID 65532 and mode 0400. Adapt ownership for user namespace remapping. The connector reads a [file-mounted token](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/configure-tunnels/run-parameters/) through [Compose secrets](https://docs.docker.com/compose/how-tos/use-secrets/).

```sh
docker compose config --quiet
docker compose pull
docker compose up -d --wait --wait-timeout 90
docker compose ps
docker compose exec -T site /caddy health
```

Verify that no host ports are published and the connector is healthy in Cloudflare. Configure one published hostname for the portfolio pointing to `http://site:8080`. Keep management services out of the tunnel. Configure HTTP to HTTPS redirection and avoid script injection or HTML rewriting at the edge.

## Launch and routine checks

- From an external network, verify HTTPS, all four permalinks, images, project links and the browser console. Check response headers against `infra/Caddyfile` and confirm there are no mixed-content warnings.
- Once HTTPS works reliably, enable HSTS at the edge for the portfolio hostname with a short initial lifetime. Increase only after checking renewal and rollback. Leave preload and subdomain coverage off.
- Configure an external HTTPS check for the homepage every five minutes and alert on two consecutive failures. Review container health, tunnel status and resource use. Health probes alone do not restart unhealthy containers.
- Review pinned dependency and connector updates monthly and promptly after advisories. Redeploy through the same checks. Keep the last healthy image digest and matching Compose configuration offline.

## Recovery

Record the current digest before every change. Replace `SITE_IMAGE` with the approved new digest, run `docker compose pull site`, then `docker compose up -d --wait --wait-timeout 90 site`. Verify public access. If a check fails, restore the previous digest and matching configuration and repeat those commands. Test both directions offline with `sh infra/rehearse.sh elfudo:previous elfudo:local` using two locally available images. This creates a temporary isolated project without a tunnel.

To rotate a token, rotate it in Cloudflare, replace the protected token file, recreate the connector with `docker compose up -d --force-recreate tunnel`, and verify the new connection. Revoke stale connections. For suspected compromise, disable the public route first. Keep tokens and unsanitised logs out of tickets and screenshots.

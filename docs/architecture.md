# Architecture and security decisions

## Static HTML and small enhancements

Astro builds the four editions and eight project entries into one HTML document. The fragment is the active tape. The browser module synchronises visibility, current link, project layout and in-page focus. Standard links and native disclosure controls keep the full document usable without scripting. All images and fonts are local. Only the static build and the web server are needed at runtime.

The same collection schema supports individual projects and spoiler-free collections of CTF challenges. Content in hidden elements is public. Review every source, screenshot and figure before committing it. Labels, role copy and artwork are editorial material. The X-ray result is specific to the dataset in the linked repository.

## Trust boundaries

```text
Visitor ── HTTPS ── Cloudflare edge
                        │
                outbound tunnel connection
                        │
                cloudflared · egress + origin networks
                        │
                HTTP on internal Docker network
                        │
                 Caddy · static files only
```

Cloudflare terminates visitor TLS. A named connector opens outbound connections. Only that connector receives the tunnel token. The Caddy container has no public port or external network, runs as UID 10001, and has no admin endpoint. Both services use read-only filesystems, dropped capabilities, resource limits and a ban on privilege escalation. The egress network alone does not restrict access to the home LAN. Isolate this host or VM and enforce firewall policy separately.

- **Browser injection** — local assets and an external-script CSP. Treat repository authors as trusted. Review Markdown and prohibit untrusted HTML.
- **Supply chain** — pin actions, Docker bases and the tunnel by digest. Commit pnpm and Go checksums. Two pnpm overrides keep the transitive SVGO parser packages on patched releases. Retest before removing them. Scan the site image and repository before release.
- **Origin compromise** — static files, read-only root, no shell, no application database and no Docker socket. Caddy is built with just the required HTTP modules and a local health command. Check upstream Caddy, Go and module updates together.
- **Credential exposure** — keep the tunnel token on the server. No deployment key is required by CI. If the connector is compromised, remove the public route, rotate credentials and review the Cloudflare account and host before restoring access.
- **Availability** — monitor from outside the home network. Container health detects an unresponsive origin. ISP outages and edge outages require separate checks.

## Release boundaries

Public ingress, DNS, production TLS and uptime claims require checks on the actual home server. Local smoke tests cover the origin only. Field Core Web Vitals require real visitor data. The site includes no third-party analytics.

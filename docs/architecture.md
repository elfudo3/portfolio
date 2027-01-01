# Architecture and security decisions

## Static HTML and small enhancements

Astro builds the profile, four editions, ten projects and their technology logos into one HTML document. Tape links use URL fragments. The browser module synchronises visibility, current link, persistent theme and in-page focus. Standard links and native disclosure controls keep the full document usable without scripting. All images and fonts are local. Only the static build and the web server are needed at runtime.

The terminal background runs in a same-origin worker using OffscreenCanvas and WebGL. It pauses when the tab is hidden. Browsers without support keep a static background. As a cassette approaches the viewport, the deck loads the Liquid Drag shader and adjacent images. The viewport lens and the CSS clips on the incoming and outgoing introductions share one curved boundary. Text links, keyboard controls and horizontal swipes work independently of WebGL. Reduced motion skips the shaders, letter scrambling, pixel wipes and logo animation. The build test caps all generated JavaScript, including the worker and deferred effects, at 30 KiB gzipped.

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

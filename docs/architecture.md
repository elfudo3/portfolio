# Architecture and security decisions

## Workstation and navigation

The default page enhances the static HTML with a Three.js desk. The initial text route and direct project links skip the renderer. The same HTML anchors and project details support the 3D controls, search and browser history. The search index reads rendered project titles and tags. Queries use literal comparisons and results use text nodes. History is capped at 50 commands and lives only in memory.

The GLB contains the curved CRT. The renderer projects a native input and keyboard-accessible results within its glass. Search records the pending project until cassette selection. The matching cassette loads that project while other tapes open their own indexes. Only Text view installs the secondary tape selectors and drag gestures. Local procedural geometry supplies the other objects. The renderer projects HTML controls over the models and switches to a separate touch layout on narrow screens. Without WebGL, use the standard controls or Text view. While the room is stationary, video frame callbacks update just the screen. Motion preferences and page visibility control playback. Camera and cassette movement use elapsed time in milliseconds. Eject runs the same tray timeline in reverse. The introduction uses a session storage flag and can be interrupted before its first text appears. Muted MP4 clips fall back to a static poster.

Caddy allows local media and permits blob URLs for images and fetches to decode embedded GLB textures. Browser tests apply the configured policy to the built page. There are no additional external script origins.

## Static HTML and small enhancements

Astro builds the profile, four editions, ten projects and their technology logos into one HTML document. Tape links use URL fragments. The browser module synchronises visibility, current link, persistent theme and in-page focus. Standard links and native disclosure controls keep the full document usable without scripting. All images and fonts are local. Only the static build and the web server are needed at runtime.

The terminal background runs in a same-origin worker using OffscreenCanvas and WebGL. It pauses when the tab is hidden. Browsers without support keep a static background. As a cassette approaches the viewport, the deck loads the Liquid Drag shader and adjacent images. The viewport lens and the CSS clips on the incoming and outgoing introductions share one curved boundary. Text links, keyboard controls and horizontal swipes work independently of WebGL. Reduced motion skips the shaders, letter scrambling, pixel wipes and logo animation. The build tests cap the lightweight JavaScript at 30 KiB gzipped and the deferred scene at 190 KiB gzipped. The combined studio media and compressed scripts must remain under 5 MiB.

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

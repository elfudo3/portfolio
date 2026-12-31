---
title: Home server architecture
discipline: network
order: 1
summary: Designing a private path from Cloudflare’s edge to this static portfolio on Linux.
tags: [Docker, Caddy, Cloudflare Tunnel]
cover: ../../assets/covers/servers.png
---

**Deployment design.** The site builds into static files. Caddy serves them on an internal container network. Only the tunnel connector needs a second network with outbound access.

**Tradeoff.** The router needs no inbound web ports. Public HTTPS terminates at Cloudflare, so availability and trust depend on that provider. This is the deployment design, pending verification on the home server.

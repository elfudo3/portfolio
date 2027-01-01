---
title: Home Server & Self-Hosting
discipline: network
order: 1
summary: I turned a ThinkPad into an Ubuntu server for streaming media and managing services across my devices.
tags: [Ubuntu, Docker Compose, SSH, Tailscale]
cover: ../../assets/covers/servers.png
---

**Self-hosting.** I use Docker Compose to run Jellyfin, qBittorrent and Homepage in separate containers. I stream media through Jellyfin on my home network and use Homepage as a dashboard for my services.

**Remote access.** I run SSH and Tailscale directly on Ubuntu. When I’m away from home, I connect through my private Tailscale network and use SSH to check container status and manage the server.

**Planned deployment.** I plan to serve this portfolio’s static files with Caddy and connect it to the public web through Cloudflare Tunnel. That setup would let me keep inbound web ports closed on my router.

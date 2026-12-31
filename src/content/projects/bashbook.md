---
title: BashBook
discipline: software
order: 2
summary: A multi-user messaging system built with Bash, named pipes and file locks.
tags: [Bash, Linux, IPC]
cover: ../../assets/covers/bash.png
source: https://github.com/elfudo3/BashBook
---

**Coordinating clients.** I used named pipes to carry requests between processes on one Linux machine. File locks protect shared state when multiple clients try to update it.

The interesting distinction is between delivering a message and coordinating an update. A pipe solves the first problem. The second requires deciding which operations need exclusive access.

---
title: Póca
discipline: software
order: 2
summary: A personal finance platform built by our software engineering team. I worked on market data and the investment portfolio.
tags: [Java, Spring Boot, React]
cover: ../../assets/covers/poca.png
logo: ../../assets/logos/poca.png
source: https://github.com/cool-coders-club-party/finance-tracker
---

**What happens when the price feed fails?** I built quote caching into our market data service. If the provider is unavailable, the service can return an older quote marked as stale. With no cached result, it reports that the quote is unavailable.

I connected the API to a React portfolio view with historical charts, holdings and a purchase preview. I also wrote tests for quote and price history failures and documented the endpoints.

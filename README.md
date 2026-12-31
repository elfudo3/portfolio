# elfudo

Jakub Zeman’s single-page portfolio opens on his profile. Scroll to the tapes, drag anywhere in the tape introduction horizontally or use the arrow keys on a tape link. The four editions have shareable links at `/#software`, `/#network`, `/#data` and `/#security`. The Motion control remembers the visitor’s preference. System reduced motion takes precedence.

## Local development

Use Node 24 and pnpm 10.15.0. With nvm installed, run the following from the repository root.

```sh
nvm install
nvm use
npm install --global pnpm@10.15.0
pnpm install --frozen-lockfile
pnpm dev
```

Open the URL printed by Astro. Run `pnpm build` and `pnpm preview` to inspect the static production bundle.

## Editing the portfolio

- Edit the introduction in `src/components/Profile.astro` and the timeline, education and leadership in `src/components/Experience.astro`. Update both when the internship begins.
- Maintain the technology directory and icon mapping in `src/stack.ts`. Choose technologies with icons from that directory for each tape in `src/disciplines.ts`.
- Add a Markdown entry under `src/content/projects/`. Start with an existing entry and choose an unused filename and display order within its discipline. Astro validates the frontmatter and resolves image references at build time.
- Use `source` for a public HTTPS repository and `evidence` for a real project figure with alt text. The decorative project covers are editorial illustrations. Keep private challenges, credentials, patient images and raw server screenshots out of this repository.
- Review [artwork sources and generation prompts](docs/artwork.md) before replacing assets. A CV link can be added when a reviewed public PDF is available.

## Verification

```sh
pnpm exec playwright install chromium firefox webkit
pnpm format:check
pnpm lint
pnpm check
pnpm build
pnpm test
pnpm test:e2e
pnpm audit
```

The bundle tests and browser tests consume `dist/`. Playwright starts its own preview on loopback port 4330. Screenshots are compared on Chromium for macOS at widths of 390 and 1440 pixels. After reviewing intentional design changes, refresh them with `pnpm test:e2e visual.spec.ts --project chromium --update-snapshots`. Functional tests run on all three engines. Test keyboard operation, motion preferences, contrast and zoom manually before release.

See the [architecture and security notes](docs/architecture.md) and [deployment runbook](docs/deployment.md).

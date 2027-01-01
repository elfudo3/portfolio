# elfudo

Jakub Zeman’s single-page portfolio opens on his profile. Scroll to the tapes, drag anywhere in the tape introduction horizontally or use the arrow keys on a tape link. The four editions have shareable links at `/#software`, `/#network`, `/#data` and `/#security`. The Motion control remembers the visitor’s preference. System reduced motion takes precedence.

## Run locally

Run all commands from the repository root. Start one server at a time and press `Ctrl+C` in its terminal to stop it.

### First-time setup

With `nvm` installed, use the Node.js 24 version specified in `.nvmrc` and install the project dependencies.

```sh
nvm install
nvm use
npm install --global pnpm@10.15.0
pnpm install --frozen-lockfile
```

### Develop with live updates

```sh
nvm use
pnpm dev
```

Open the URL printed by Astro, usually [http://localhost:4321/](http://localhost:4321/). The page updates as you save changes.

### Build and preview production

```sh
nvm use
pnpm build
pnpm preview
```

Open the URL printed by Astro. The preview serves the static files generated in `dist/`. After editing the source, stop the preview and rerun the build and preview commands to see your changes.

### Serve an existing build with Python

If `dist/index.html` already exists, you can preview it with Python 3 alone.

```sh
python3 -m http.server 4321 --bind 127.0.0.1 --directory dist
```

Open [http://127.0.0.1:4321/](http://127.0.0.1:4321/). This server is accessible only from your computer.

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

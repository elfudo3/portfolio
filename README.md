# elfudo · Interactive workstation

The first visit in a tab opens on Jakub’s CRT and pulls back to reveal the desk. Click, tap or press a key to skip the introduction. Reduced motion and direct links skip it automatically.

Click a cassette or drag it into the stereo to explore its projects. Release it outside the player or press Escape to cancel a drag. Use **Eject · Desk** or Escape to return it before choosing another one. **My background** opens experience, education and leadership. The business card opens contact links. The lamp switches lighting, and sound starts off.

Click the monitor or start typing to search. Try `linux`, press Enter, use Down to highlight a project and press Enter again. The CRT identifies the matching tape. Click the highlighted cassette or press Enter to load it. Choosing a different cassette or pressing Escape clears the suggestion.

Try `poca`, `ctf`, `whoami`, `help`, `ls`, `projects`, `neofetch` or `clear`. Up recalls commands and Tab completes a unique name. Search stays in this tab and never invokes a shell.

- Open `?view=text` for the lightweight, scrollable version. Without JavaScript, the static portfolio remains accessible.
- Share a tape with `#software`, `#network`, `#data` or `#security`. Use `#project-terminal-trainer` for a project.
- [Workstation model credit](public/studio/credits.md). Only the compressed, silent Memoji clips and poster belong in the site.

## Compare both versions locally

Use separate terminals for the two worktrees. Run the first-time setup below in each new checkout. Preview processes bind to your computer only.

| Checkout                                            | Command                                                   | Address                               |
| --------------------------------------------------- | --------------------------------------------------------- | ------------------------------------- |
| `portfolio` on `main`                               | `pnpm dev --port 4321`                                    | [Current](http://localhost:4321/)     |
| `portfolio-v2` on `feature/interactive-workstation` | `pnpm build && pnpm preview --host 127.0.0.1 --port 4322` | [Workstation](http://127.0.0.1:4322/) |

In V2, stop the preview with `pnpm exec astro preview stop` before using `pnpm dev --host 127.0.0.1 --port 4322` for live edits. Run `pnpm exec astro dev stop` to stop that development server. Each command runs in its own worktree.

## Run locally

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
- Maintain the technology list and icon mapping in `src/stack.ts`. Choose technologies with icons from that list for each tape in `src/disciplines.ts`.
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

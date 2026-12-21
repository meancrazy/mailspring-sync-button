# mailspring-sync-button

Adds a **Sync** button to the Mailspring toolbar, directly to the left of the
Compose button. It runs the built-in `window:sync-mail-now` command — exactly
what F5 and the *File → Sync New Mail Now* menu item do.

Based on [Mailspring-Plugin-Starter](https://github.com/Foundry376/Mailspring-Plugin-Starter).

## How it works

- `src/main.js` registers the button at
  `WorkspaceStore.Location.RootSidebar.Toolbar` (the toolbar segment above the
  account sidebar, where Compose lives).
- The toolbar is a flexbox whose children are positioned by CSS `order`:
  the Activity bell uses `order: 100`, Compose `order: 101`. Our button takes
  `order: 100` as well; because plugin components are registered after the
  core ones, DOM order places it right after the bell — i.e. left of Compose.
- The click handler dispatches a bubbling `CustomEvent('window:sync-mail-now')`
  on `document.body` — the core registers its handler (F5's target) exactly
  there as a DOM event listener, so this is the same path as F5
  (`src/window-event-handler.js` → `AppEnv.mailsyncBridge.sendSyncMailNow()`).
- While a sync runs, the button is disabled and its icon spins. Sync state
  comes from the app's own `FolderSyncProgressStore` (the source of the
  "Checking for mail" phrase): the component listens to the store and reacts
  to `isSyncing()`. For the first ~2 s after a click the button holds itself
  busy, since the `wake-workers` message reaches mailsync asynchronously;
  after that the store owns both the spin and the unlock.
- The button is deliberately **icon-only** (like `NewItemButton`'s compact
  mode), because the toolbar segment above the sidebar has a fixed width and
  its items are `flex-shrink: 0` — a labeled button would push Compose out of
  the segment and under the search field. The `title` tooltip carries the
  label instead: "Sync New Mail Now (F5)".
- The icon is a hand-drawn SVG in the style of Mailspring's own `SVGIcons`
  (recreating the look of Noun Project #4899145, "Sync" by Rolas Design) so it
  follows the theme colors automatically.

## Tests

Specs live under `specs/` following the Mailspring 2.x convention: the app's
own spec loader (`app/spec/spec-runner/spec-loader.ts`) scans a package's
`specs/` directory for files matching `*-spec.(js|jsx|ts|tsx)`. (The
[Writing Specs](https://foundry376.github.io/Mailspring/guides/WritingSpecs.html)
guide's *Developer → Run Plugin Specs* Jasmine window is 1.x / Atom-era and is
**gone from the shipped 2.0.2 app** — `specMode` requires a non-packaged
developer build, so the installed app can't run specs.)

So these specs run **outside** the app under **vitest + jsdom**, with React
pinned to 17.0.2 (the version Mailspring 2 ships) and a stub for
`mailspring-exports` (`specs/support/mailspring-exports-stub.js`), aliased in
`vitest.config.js`. They cover registration on activate/deactivate and the
button behavior: icon-only rendering, the `window:sync-mail-now` dispatch,
lock/spin state, the store-driven unlock and the ~2 s post-click grace.

```bash
npm test   # vitest run
```

Support files (the export stub, the CI job-summary renderer) live in
`specs/support/` — the built-in loader only requires `*-spec.*`, so it ignores
them. To run these specs with Mailspring's own runner instead (requires a
source checkout, and porting the specs to Jasmine globals + @testing-library/react
since the runner injects Jasmine, not vitest), point it at the folder:

```bash
# from a Mailspring 2.x source checkout
npm test -- --spec-directory="$PWD/../mailspring-sync-button/specs"
```

## Building (development)

```bash
npm install
npm run-script build   # compiles src/ -> lib/
```

Mailspring does not transpile plugin sources, so `lib/` must exist at runtime.
It is **not committed** — CI builds it and end users get it from the release
archive; for local development just build before reloading the window.

## Installing (end users)

CI ships a ready-to-use archive: every `v*` tag triggers the pipeline (unit
tests → `tsc` → zip), and the resulting
`mailspring-sync-button-<version>.zip` is attached to the release.
Download it from the **Releases** page and unpack it into the plugins folder —
the archive has a top-level `mailspring-sync-button/` directory, so unzipping
directly into `~/Library/Application Support/Mailspring/packages` installs it:

```bash
unzip ~/Downloads/mailspring-sync-button-*.zip \
  -d ~/Library/Application\ Support/Mailspring/packages
```

Then reload the main window (⌘⌥L / Developer → Reload) — no full app restart
needed. `syncInit: true` in `package.json` makes the button appear immediately
instead of after the default ~2 s plugin-load delay (verified in 2.0.2:
`src/package-manager.js:108`).

To install from source instead (git checkout), run the Building steps above
first and copy the folder into `packages` — a bare checkout has no `lib/`.

## Uninstalling

Remove the folder from `packages` and reload the window.

## Contributing

Fork the repository and open a pull request against `main` — see
[`CONTRIBUTING.md`](CONTRIBUTING.md) for the short checklist. If you prepare
changes with an AI coding agent, have it read [`AGENTS.md`](AGENTS.md) first:
several choices in this plugin look odd but are verified workarounds for
Mailspring 2.0.2 specifics.

## License

Copyright © 2026 Dmitrii Smirnov

This program is free software: you can redistribute it and/or modify it under
the terms of the GNU General Public License as published by the Free Software
Foundation, either version 3 of the License, or (at your option) any later
version. This program is distributed in the hope that it will be useful, but
WITHOUT ANY WARRANTY; without even the implied warranty of MERCHANTABILITY or
FITNESS FOR A PARTICULAR PURPOSE. See the [`LICENSE`](LICENSE) file (GPL-3.0
or later) for the full text — it also applies to the release archives attached
to GitHub Releases.

The button's icon is an original hand-drawn SVG in the style of Mailspring's
own icons, recreating the look of ["Sync" by Rolas
Design](https://thenounproject.com/icon/sync-4899145/) (The Noun Project,
#4899145); that attribution travels with the artwork.

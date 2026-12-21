# AGENTS.md

Working notes for AI coding agents (Codex, Claude Code, Copilot, opencode,
Cursor all read this file on clone) and for humans doing the same. Everything
here was verified against the shipped **Mailspring 2.0.2** app; the plugin
predates that work and depends on it.

## Ground rules

- The canonical public repository is
  <https://github.com/meancrazy/mailspring-sync-button>. Contributions flow as
  fork + pull request there.
- The code is **GPL-3.0-or-later** (`LICENSE`, notice in the README's License
  section). Reusing it in a new project is allowed — but the `LICENSE` file,
  the copyright notice and the icon attribution must travel with it, and any
  derivative stays under GPL too. Copying this code into a fresh, unrelated
  repository without those notices is not a license-compliant use.
- This plugin is deliberately tiny. Before "simplifying" or modernizing
  anything, read the gotchas below — several choices that look odd (icon-only
  button, raw DOM event dispatch, a hard-coded `order: 100`, a 2-second timer)
  are verified workarounds, not accidents.

## Layout

- `src/main.js` — `activate`/`deactivate`: registers and unregisters the
  toolbar component. Nothing else happens at activation.
- `src/sync-toolbar-button.jsx` — the React component: SVG icon, click handler,
  busy/spin state.
- `styles/main.less` — toolbar `order`, the spin animation (disabled under
  `prefers-reduced-motion`).
- `specs/` — vitest specs named `*-spec.jsx` (Mailspring's own loader scans
  this folder and this pattern); `specs/support/` holds the export stub and
  the CI summary renderer — not named `*-spec.*`, so the app's loader ignores
  them.
- `lib/` — build output. **Gitignored — never commit it.** Mailspring loads
  the plugin from here.
- `tsconfig.json` — `tsc` compiles `src/` → `lib/` (JS/JSX with `allowJs`;
  using "ts" tooling is the Plugin-Starter convention).

## Commands

```bash
npm install            # dev deps only; React 17.0.2 is a devDependency on purpose
npm run-script build   # tsc: src/ -> lib/ (Mailspring does NOT transpile sources)
npm test               # vitest run (jsdom)
```

## Mailspring 2.0.2 gotchas (verified on the installed app)

1. **Mailspring does not transpile plugins.** `package.json` `main` points at
   `./lib/main`, so a source checkout that was never built contributes nothing
   to the UI. Build first, install second.
2. **There is no global `atom`.** 1.x-era docs and examples still reference it;
   2.x ships `window.AppEnv` only. `AppEnv.commands.add(target, name, cb)` is
   just `target.addEventListener(name, cb)`, and `AppEnv.commands.dispatch(name,
   detail)` sends to `document.activeElement` — the Atom-style
   `dispatch(target, name)` signature does not exist. The reliable way to run a
   core command regardless of focus is a bubbling `CustomEvent` on
   `document.body`, which is exactly what this plugin does.
3. **The sync trigger.** "Sync New Mail Now" (F5, the File menu item) is the
   command `window:sync-mail-now`; the core registers its listener on
   `document.body` (app `src/window-event-handler.js` →
   `AppEnv.mailsyncBridge.sendSyncMailNow()`). Dispatching that event is the
   same path F5 takes — do not talk to mailsync directly.
4. **Toolbar position is CSS `order`, not an index.** The component registers
   at `WorkspaceStore.Location.RootSidebar.Toolbar`. In the toolbar row the
   Activity bell sits at `order: 100` and Compose at `order: 101` (app
   `static/style/workspace.less`, activity package `list.less`); taking
   `order: 100` too places us left of Compose, because plugin components attach
   after the core ones and DOM order breaks the tie. There is no insertion-index
   API. (One extracted app reported Compose at `-101` on Linux/Windows — that
   placement was not exhaustively verified there; check before touching
   `order`.)
5. **Icon-only is a hard constraint.** The toolbar segment above the sidebar
   has a fixed width and its items are `flex-shrink: 0`; a labeled button
   pushes Compose out of the segment, under the search field. The label belongs
   in the `title` tooltip ("Sync New Mail Now (F5)"). The button reuses the
   core `btn btn-toolbar narrow` classes so theme metrics apply.
6. **Sync state has two quirks.** The app's notion of a running sync is
   `FolderSyncProgressStore.isSyncing()` (the same store behind the "Checking
   for mail" status, via `getSummary().phrase`). First, right after a click the
   store may still report `false` because the `wake-workers` message reaches
   mailsync asynchronously — so the component holds itself busy for up to 2 s
   (`_clickPending`), then the store owns the spin and the unlock. Second, the
   phrase changes while `busy` stays true ("Checking for mail" → "Scanning
   messages"), so the tooltip phrase is component state, never read fresh at
   render time.
7. **`syncInit: true`** in `package.json` skips the default ~2 s plugin-load
   delay so the button appears immediately (app `src/package-manager.js:108`).
8. **The in-app spec runner is gone.** Mailspring 2 still scans a package's
   `specs/` for `*-spec.(js|jsx|ts|tsx)`, but the packaged app cannot run
   them: the "Developer → Run Plugin Specs" Jasmine window is 1.x-era, and
   `specMode` requires a non-packaged developer build. Tests therefore run
   **outside** the app under **vitest + jsdom**, with `react`/`react-dom`
   pinned to **17.0.2** (the version Mailspring 2 ships) and `mailspring-exports`
   aliased to `specs/support/mailspring-exports-stub.js` (see
   `vitest.config.js`).
9. **Keep the stub honest.** If `src/` starts importing anything new from
   `mailspring-exports`, mirror it in the stub. The stub's `React` must stay
   the real pinned 17.0.2 package so component tests exercise the same
   reconciler the app uses.

## Testing

`npm test` covers registration/unregistration (`specs/main-spec.jsx`) and the
button (`specs/sync-toolbar-button-spec.jsx`): icon-only render, the
`window:sync-mail-now` CustomEvent dispatch, lock + spin, the store-driven
unlock and the ~2 s post-click grace. Run it before every commit; CI runs it
on every push and gates the release job on it.

## Release process

1. Bump `version` in `package.json` — the release archive is named after it.
2. Commit, then tag `v<version>` (a plain tag is fine) and push the tag.
3. The ship workflow runs tests → `tsc` → zip. It builds a top-level
   `mailspring-sync-button/` folder containing `package.json`, `LICENSE`,
   `README.md`, `lib/`, `styles/`, and attaches
   `mailspring-sync-button-<version>.zip` to the tag's release (re-runs
   replace a same-named asset). There are two sibling copies of the pipeline,
   `.github/workflows/ship.yml` and `.gitea/workflows/ship.yml`, tuned per
   platform (GitHub side: server_url guard, `Bearer` auth, uploads host) —
   **keep both copies logically in sync when editing either**.
4. Users install by unzipping into the Mailspring packages folder (macOS:
   `~/Library/Application Support/Mailspring/packages`) and reloading the
   window (⌘⌥L). No restart, no app-store plugin registry involved.

## Style

Plain ES modules + JSX in `src/`, no hooks needed (class component,
`displayName` set), LESS importing `ui-variables` so themes color the button,
BDD `describe`/`it` in `specs/`. Do not add runtime dependencies: the app
provides React and everything else through `mailspring-exports`.

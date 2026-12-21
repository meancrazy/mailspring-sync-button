# Contributing

A small plugin, a light process.

## Before you code

Read the README's *How it works* section — several odd-looking choices (the
icon-only button, the CSS `order` trick, the 2-second post-click grace) are
verified workarounds for Mailspring 2.0.2 specifics. If you work through an AI
coding agent, have it read [`AGENTS.md`](AGENTS.md) first.

## Making a change

1. Fork <https://github.com/meancrazy/mailspring-sync-button> and branch off
   `main`.
2. `npm install && npm test` — should pass before you start.
3. Make the change; add or adjust a spec in `specs/` for anything behavioral
   (name it `*-spec.jsx`).
4. `npm test && npm run-script build` must pass. CI builds and ships `lib/`,
   so a build break is a release break.

## Pull requests

Open a PR against `main`. Say which Mailspring version (Mailspring → About)
and OS you tested on; a screenshot of the toolbar helps. Keep the `LICENSE`
file and the notices in the README's License section intact.

## Reporting problems

Issues are welcome — include Mailspring version and OS, and what the toolbar
shows instead (or nothing). Window reload (⌘⌥L) and a fresh
`npm run-script build` resolve most local confusion; mention what you tried.

## Reusing the code

`mailspring-sync-button` is GPL-3.0-or-later: you may use, study, share and
modify it, but distributions and derivatives must stay under the same license
with the `LICENSE` file, the copyright notice and the icon attribution
preserved. That includes copies embedded in dotfile repos, gists or agent
workspaces that get published anywhere.

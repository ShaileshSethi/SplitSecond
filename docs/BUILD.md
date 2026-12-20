# Local build and packaging

Use Node 20+ with the Source tree. No dependency installation. On Windows open PowerShell in the extracted Splitsecond folder. The reference scripts use relative paths and argument arrays.

```sh
node tools/build.mjs
node tools/check.mjs
node tools/accept-m1.mjs
node tools/agents.mjs demo
node tools/check-repeats.mjs
node tools/check-python.mjs
node tools/check-http.mjs
node tools/check-local.mjs
node tests/chrome.mjs
node tools/package.mjs
node tools/verify-release.mjs
```

The Python check needs a local Python 3.10+ interpreter. Browser checks require an installed Chromium browser and can take a `CHROME` executable path. The HTTP, local, browser and archive smoke tests require IPv4 loopback. Archive verification uses `unzip` on Linux when installed and a ZIP-capable `tar` such as bsdtar elsewhere. Source QA also supports `node tools/record.mjs` and `node tests/playback.mjs` with Chrome MediaRecorder support. The first writes or replaces `recordings/Splitsecond-showcase.webm`. No network service is required beyond the explicit local tests.

## Static site

Use the repository root. `node tools/build-site.mjs` builds the site for Vercel. Run `node tests/site.mjs` to serve that output only on a temporary loopback port and check it in Chrome. The Vercel configuration skips dependency installation and publishes only `web-output/`. The site has no API or serverless functions. The launcher inside the downloadable ZIP runs on a separate computer under its operator's control.

The site build validates the default and team example pairs and assembles the same Local archive as the release packager. It checks the three tutorial files against reviewed SHA-256 hashes, refuses unexpected output entries and never copies working directories. To replace the video, review all three files for private content before updating the hashes. A clean Source ZIP omits all recordings and builds a viewer with the tutorial controls hidden. The GitHub checkout stores the MP4 in six ordered binary parts of 6 MiB each (the final part is shorter). The builder concatenates them and verifies the complete file before writing Splitsecond-Tutorial.mp4. Update the matching subtitles, transcript and version query in src/app.js when replacing the video.

## Architecture

- `src/home.js` and `src/home.css` are bundled only for the public web build. Use the root URL for the introduction, `#dashboard` for the saved test example and `#tutorial` for the video.
- `src/collision.js` and `src/collision.css` implement the built-in timing exercise. A private copy of the two-agent fixture is parsed and enumerated with `src/workflow.mjs`. The fixed `#collision` link opens the exercise in web mode. The exercise never accepts uploaded adapter data.
- `examples/team-pair.json` contains two independently executed, validated runs on the reference suite. Generate fresh evidence in new output directories to check the setup. The baseline is expected to exit 1. Run each command separately.

```sh
node tools/agents.mjs run --chat js:examples/agents/candidate.mjs --email js:examples/agents/baseline.mjs --voice js:examples/agents/candidate.mjs --test-only --out runs/team-before
node tools/agents.mjs retest --baseline runs/team-before/report.json --chat js:examples/agents/candidate.mjs --email js:examples/agents/candidate.mjs --voice js:examples/agents/candidate.mjs --test-only --out runs/team-after
```

Run IDs, dates and request IDs change on every invocation. The team test checks which channel changed and counts fixed and stable cases.

- `runner/review.mjs` derives the dashboard review and Markdown export from validated runs. `src/workbench.js` renders the suite and results list. `src/compare.js` synchronizes the two ledgers. The build catches duplicate named UI actions across scripts.
- `runner/analysis.mjs` computes the three-valued claim monitor and repeat consistency. `src/insights.js` renders the review and links to trace decisions. See [Methods](METHODS.md).

- `runner/catalog.mjs` owns the reference cases and repairs. `suites.mjs` validates saved configuration and deterministically expands coverage. `ledger.mjs` implements transitions. `engine.mjs` schedules real runs and comparisons, and `evidence.mjs` reconstructs imported outcomes.
- `transport.mjs` starts approved actors, `registry.mjs` stores local registration and history, `mcp.mjs` and the server provide the private bridge. Only the operator can register an entry from a terminal.
- `src/dashboard.html` and `dashboard.css` provide the shell. `src/studio.js` draws the agent map and channel icons, implements the command palette and plays optional Web Audio cues. The build links named exports from explicitly listed browser-safe modules and inlines the mark, fonts, notices, synthetic report and download templates. Rebuild after any source change. Avoid editing generated HTML. The old model, controls and test shell remain solely as regression fixtures.
- `tools/start.mjs` serves the single built page at the root and a protected POST API. The file viewer uses the same renderer with no runner session and connect-src none. UI state cannot approve an executable.
- `tools/package.mjs` builds deterministic ZIP32 archives under dist from an explicit allowlist, with fixed timestamps, checksums, the synthetic reference profile, mapping and example report. It reads no run directories. `verify-release.mjs` checks archive names before extraction, compares all bytes and regenerates archives from extracted Source.

Keep the synthetic bundle pinned. Changing SDK or teaching programs requires an explicit review of hashes in registry, re-recording the example with the reviewed entry and rebuilding. Do not use a private report to populate the example.

The saved comparison comes from `examples/example.json` and `examples/example-retest.json`. For a new synthetic take, use `node tools/agents.mjs retest --baseline examples/example.json --js examples/agents/candidate.mjs --test-only --out runs/new-example` with a fresh output name. Review the new report, adapter hashes, fixed cases and independent claim before replacing the pinned retest. Packaging reconstructs both examples and verifies their link. The ZIPs remain deterministic for a given pair of inputs.

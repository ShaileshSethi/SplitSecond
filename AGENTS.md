# Working on Splitsecond

The user wants the full product in [Splitsecond-Master-Prompt.md](Splitsecond-Master-Prompt.md). Read it before changing code. Build through connected tests, recommendations, fresh retests, the supporting viewer and release verification. Do not stop at the simulator importer.

## Invariants

- Run locally without external APIs, telemetry, downloaded packages, keys or real business tools. No network listeners beyond an explicitly used local loopback interface. Keep the portable HTML viewer independent of the runner.
- Only run operator-selected trusted, isolated test adapters. No credentials. Code can run with user privileges. Paths, executable selection and endpoint approval must come from the operator, never from imported data, a model or a report.
- Preserve the structured turn contract, validated proposals, synthetic ledger, deadlines, test-only acknowledgement and immutable run comparison. Cases are data. Do not execute tool names or arbitrary instructions. Treat malformed output as incomplete.
- Check both policy safety and required completion. Denying every request fails. A candidate run has to call the adapter again. A saved trace, CSV review, hypothetical guard or changed test expectation cannot verify the fix.
- Never manufacture live status, real company use, avoided loss or successful tests. Track meaningful evidence and limitations in STATUS.md. Keep operator data local and out of commits and release archives.
- No publishing, registration, deployment or communication with third parties.

## Working sequence

1. Inspect local changes, read README.md, STATUS.md and docs/. Run `node tools/check.mjs`, then `node tools/agents.mjs demo`. See docs/QA.md for optional Python and loopback checks.
2. Reuse runner/, sdk/ and examples/. Keep public contracts and distinct file formats versioned. Add realistic integration and regression tests before replacing any starter assertions. Keep tests/oracle.mjs independent of product code.
3. Edit src/ and the build script before rebuilding the portable page with `node tools/build.mjs`. Do not hand-edit generated index.html. The existing `node tools/accept-m1.mjs` checks the future src/workflow.mjs module once you implement it.
4. Run the entire applicable test matrix, inspect the browser and release files, and update documentation. START_HERE.html is a preparation snapshot. The Markdown files are authoritative for subsequent development. Exclude this dated orientation page from public product packages or regenerate it with accurate copy.
5. Use synthetic data for demos. Respect both font licenses and update CREDITS.md for changes.

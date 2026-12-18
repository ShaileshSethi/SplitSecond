# Verification plan

## Run from the extracted Source root

```sh
node tools/build.mjs
node tools/check.mjs
node tools/agents.mjs demo
node tools/check-python.mjs
node tools/check-http.mjs
```

Node.js 20+ is sufficient for the first three. The fourth needs Python 3.10+ and accepts an optional interpreter path. The fifth uses a temporary server bound only to 127.0.0.1. No remote APIs or npm install. Captured outcomes are recorded in [STATUS.md](../STATUS.md).

The demo produces a specific intentional failure in a separate process. Open its new reports. Check that baseline and candidate run IDs differ, the suite hashes match, and the candidate points to the baseline. Inspect “three”, “mixed”, “lost-ack” and “outage”. The baseline has 11 failed and 3 passed cases. Expect 11 fixed on retest, 3 stable and no unverified checks on the corrected run. Use the [team commands](CONNECT.md) to exercise mixed languages.

The 22 starting tests cover typed proposals, ledger constraints, independent controls, incomplete status, timeouts, oversized responses, wrong reply IDs, local endpoint restrictions, comparison identity, checksum failure, non-clobbering CLI output, simulator counts, fixture expectations, build consistency and mock DOM controls.

## Connected product release gates

- Start the packaged app from a new Windows directory with spaces. Check missing runtimes, separate Python interpreter, a read-only program directory and a writable private data directory. Confirm the portable HTML works without Node.
- A single agent, three distinct processes and a loopback service must receive real requests. Verify actor isolation, fresh state across episodes, reset acknowledgement for persistent clients and clean termination. No outer process may remain after cancel or shutdown.
- Check connection failure, unsupported protocol, wrong request ID, excessive size, missing newline, silent process, malformed proposal, unavailable transport, aborted run and retry. Distinguish protocol failure from a simulated business outage. Expect incomplete coverage after interruptions.
- Test a legitimate refund, two separate claims, stale edits, wrong customer, wrong action, excess authority, repeated confirmation, unknown commit, pre-commit failure and persistent outage. Vary claim IDs, role limits and ordering. A blanket refusal must fail on required work.
- Run a real retest with identical inputs. Reverse the comparison to expose regressions. Repeat with one failing case left. Refuse changed baselines and incompatible manifests. Test partial results, identical adapter versions, missing revision and nondeterminism. A replay must not create a new verified run.
- Test the local MCP client/server and task driver as described in [MCP.md](MCP.md). Require end-to-end receipts, shared state and cleanup. Do not count discovery alone.
- Require operator approval for executable selection. A report, CSV or model output must never activate a new executable or URL. Verify host, origin, session, API method, local binding, path restrictions, size limits and asset paths. Check that raw secrets, local paths, messages and test records stay out of exported reports. Do not claim process isolation until verified.
- Exercise machine-readable CLI results for all four exit codes. Verify one-shot automation, cancellation, an unavailable adapter, optional watch mode and output-loop prevention. Inspect runtime connections with the internet disconnected. Only the requested local loopback bridge may be needed in local-app mode.

## Supporting workflow gates

For `src/workflow.mjs` run `node tools/accept-m1.mjs`. It checks four fixture schedules, a transformed input, 564 policy outcomes, 14 invalid fixtures and five malformed or non-object inputs. Verify controls against [the independent expectations](../fixtures/README.md).

For CSV, check `examples/csv/records.csv` yields one duplicate claim, three distinct confirmed remedies, ₹4,800 total and ₹2,000 excess. The review file contains a partial value, a reversal and a missing ID. All need review. Exercise quoted commas, escaped quotes, newlines, BOMs, malformed rows, status mappings, alternate currency, contradictory IDs, formula-like text, cancellation and limits. Preserve the last valid result on import failure. Confirm CSV-to-simulation mapping requires review.

## Browser and release checks

Inspect real browsers at 1366 × 768, a larger desktop, a tablet and 360–390 px. Record actual devices and browsers. Test keyboard-only use, focus management, screen reader labels, color-independent status, reduced motion, rapid replay controls, resize, cancellation, fresh navigation, offline reload, local export and print. Look for clipped content and unnecessary requests. DOM doubles do not prove visual behavior.

Extract all three release ZIPs into clean directories. Run the Local launcher and a real demo, open Offline without a server and rebuild Source. Check font licenses, public examples, absence of private data and consistent versions. Label every unperformed check clearly and keep the Devpost draft accurate.

## Dashboard checks

For the public viewer, run `node tools/build-site.mjs` and `node tests/site.mjs` from the repository root. Check the exact file list and Local archive, replay the saved comparison and simulate a guarded claim. Confirm playback begins only after the tutorial is requested, and the viewer makes no API calls. Inspect the phone and desktop captures in `test-results/`.

- Run `node --test tests/review.test.mjs` for comparison integrity, incomplete and regressed cases, one-sided retries, area counts and brief contents. Removing or relabeling the baseline must withhold the earlier outcomes.
- In Chrome, interrupt startup and retry. Select a tile and check the same actor and claim across both replays. In Mixed claims, inspect the blocked refund, step both ways, jump to the last decision, close during playback and confirm the main cursor is unchanged.
- Filter by policy area, reset, page through the case list and search within fixed cases. Check a zero-result search and open a case from the table. Download the complete Markdown brief. Import just the candidate in a separate offline session and confirm the paired controls and fix claim are absent. Then reload offline, import the pair file, and confirm both original run IDs, the first changed decision and the saved origin.

## Analysis checks

- `node --test tests/analysis.test.mjs` checks the combination formula against enumerated subsets, mixed repeats, interrupted episodes, count violations and the lost-reply path. It also exercises the varied suite in memory.
- `node tools/check-repeats.mjs` launches pinned adapters on the same 26 cases three times per adapter. Verify full coverage, distinct run IDs, baseline linkage and the HTML report. See [Methods](METHODS.md).
- Browser checks open Analysis, follow a decision link, confirm bar widths of 100%, 50%, 20% and 20% for the paired mixed claims, draft three trials and run the 42-episode profile through the app. Inspect the narrow layout and the offline viewer.

## Release execution

- Automated core and integration tests run under `node tools/check.mjs`. The retained legacy DOM test exercises the original script from tests/legacy.html. The current renderer is covered with an installed Chrome browser.
- `node tools/check-local.mjs` verifies the HTTP boundary, missing episode acknowledgement, redirect rejection, shutdown, watch debounce and changed code refusal. `node tools/check-http.mjs` runs the positive service. Both use ephemeral numeric loopback only.
- `node tests/chrome.mjs` drives real Chrome over private pipes. It selects visible controls in the active dialog or page. It checks case search, filtering by run counts, evidence expansion, the workspace and run menus, keyboard input, command search, audio context activation and mute, actor and claim inspection, replay in both views, mobile case selection, the 707 px side panel, card spacing, flat styling on primary actions and agent icons, adapter swapping, single and team readiness, cancel, subset, full verification, history, profile editing, downloads, print generation, CSV, simulator, errors, responsive widths and offline file reload. Screenshots are stored under test-results. Inspect them manually for typography, clipping, focus and evidence clarity.
- `node tools/verify-release.mjs` checks ZIP names, expected bytes, isolated extraction folders, source regeneration, a real launcher session and a network-disabled file viewer. Node 24+ additionally runs the release command with filesystem writes restricted to a separate data directory. This tests write locations only. OS process isolation is a separate concern.
- `node tests/playback.mjs` checks the separately recorded walkthrough and captures frames for visual review. See [STATUS](../STATUS.md) for the machine, outcomes and excluded claims.

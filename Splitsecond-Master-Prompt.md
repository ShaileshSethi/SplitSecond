# Build Splitsecond end to end · Connected agents

You are the lead engineer, product designer and QA owner on my laptop. Use the supplied Splitsecond-Full-Build.zip to finish a polished, offline application for testing a company's AI support agents before release. Work directly in the project. Implement, run, inspect, fix, test and package the complete product. Keep going beyond the first working screen.

A support engineer must be able to connect a test copy of one agent or a team, run cases automatically, pinpoint a policy violation, review a concrete repair, change the implementation and test the candidate again. The most important demonstration is a real second invocation. A replay of an old trace cannot verify a repair.

## 1. Start from the working kit

- Find the extracted directory with `AGENTS.md`, `runner/`, `sdk/` and `tools/agents.mjs`. If I supplied only the ZIP, safely extract its single Splitsecond directory into a fresh workspace. Preserve the archive and any edits. If two versions exist, use the one with `runner/contract.d.ts`. Inspect version control status first.
- Read AGENTS.md, STATUS.md, README.md, docs/BUILD.md, docs/CONNECT.md, docs/CASES.md, docs/MCP.md, docs/DESIGN.md, docs/QA.md, docs/ENGINEERING.md and fixtures/README.md. Inspect the source, SDKs, types, sample results, tests, brand and submission files. This prompt covers the whole release. Keep STATUS.md current.
- Run `node tools/check.mjs` and `node tools/agents.mjs demo` before editing. Run `node tools/check-http.mjs` and `node tools/check-python.mjs` where the respective runtimes are available. Inspect both newly generated reports. The starting kit has 22 automated tests. The demo should show 3 of 14 passing on a deliberately flawed program, then 14 of 14 on a separate corrected one. Preserve meaningful tests. `tools/accept-m1.mjs` targets the planned simulator importer and initially lacks its implementation.
- Make a short plan and start building. Show progress at useful milestones. Resolve routine issues locally. If blocked on one part, finish independent work and document the precise missing verification. Never upload project or user files, publish, deploy, send messages, make purchases or submit the entry.

## 2. Respect the offline boundary

Use Node.js 20+ and portable JavaScript, HTML, CSS and SVG. Keep the supplied JavaScript and Python standard-library SDKs. Support Windows first, including paths containing spaces. Python is optional for Python agents. The core app, test suite and demo must require zero external services, keys or package downloads. Use local assets and built-ins. No cloud inference, remote judge, telemetry, CDN, web fonts, runtime installs, account or production credentials. Use only local resources already present. The operator may supply an offline model, never a required dependency.

Ship two clear ways to open Splitsecond.

1. **Local app**. Build `node tools/start.mjs` and a Windows `Start-Splitsecond.cmd` launcher with clear runtime checks. Serve the dashboard only on an ephemeral IPv4 loopback address. Open the browser and print an equivalent local address. Keep the runner and trusted adapter registry in Node. Use a fresh session secret, strict host and origin checks, same-origin requests, no permissive CORS, bounded JSON, CSP, anti-CSRF protection, safe static file allowlists, cancellation, cleanup and a reliable shutdown control. Do not put secrets in URLs or logs.
2. **Portable viewer**. Build a self-contained `index.html` that opens by double-click with networking disabled. It can explore simulations, review CSVs and validated evidence, and print reports. Label imported connected runs as saved evidence. To start a process, direct the user to the local app. No local server probes from file mode.

Trust is explicit. Imported data can never select executables, commands, scripts, URLs, files or credentials. Accept user-owned adapters through an operator-controlled local registration step only. Preview type, location, channel, revision and trust boundary. Bind launch to an opaque approved ID and the reviewed file digest. Require renewed consent on change. No shell strings, arbitrary command field or code uploads through the browser. Keep a minimal process environment. Stop owned workers on failure, cancellation or shutdown. Validate lengths, deadlines, resource limits and all replies.

A local child process still has OS permissions. Make this warning visible before running company code. Require a trusted decision-only test copy with live tools disconnected. For hard isolation, support a separately provisioned network-disabled local environment using stdio, no credentials, no image pulls, minimal read-only mounts and temporary storage. Verify any claimed isolation. If unavailable, keep that option unavailable and explain why. Never silently fall back from requested isolation to an unrestricted process. A hosted-only agent can supply sanitized recorded decisions for replay. Label that evidence separately.

## 3. Make connecting a real agent the primary experience

- Open on a working “Try example” and “Connect agent” choice. Offer a guided quick start, downloadable adapter stubs and an example report. Let the engineer select a single adapter or route chat, email and voice to different local agents. Preserve the existing CLI and demonstrate a mixed JavaScript/Python team. Show which channel answered each turn.
- Reuse `runner/contract.d.ts`, `examples/turn.json` and `examples/reply.json`. Provide JavaScript and Python integration recipes for passing synthetic observations into an existing planner with its action executor replaced. The planner returns one typed proposal. Keep the actual model or policy under the company's control. Do not silently replace its responses with a bundled policy.
- Provide “Check connection” using a synthetic, side-effect-free turn. Report protocol, readiness and latency. Reject malformed, unsolicited, oversized, late and mismatched replies. Check readiness separately from policy performance. Preserve strict standard input/output and the optional fixed `http://127.0.0.1:PORT/decide` bridge. Do not follow redirects or accept remote addresses.
- Add a real local Model Context Protocol (MCP) tool server and an executable test client following docs/MCP.md. Implement stdio initialization, capability negotiation, tool discovery, validated calls, errors and cleanup. Expose only the synthetic tools. Route them through the same policy engine and ledger as the direct adapters. Supply a local driver that delivers test tasks to an MCP-capable agent. A tool server alone cannot initiate tests on an arbitrary client. Verify the full path with a round-trip test and distinguish tool-only sessions from driver-backed suites.
- Add local named profiles, per-channel permissions, role caps, claim values and validated synthetic cases. Save a versioned, data-only suite definition. Validate inconsistent policies and require review of expected outcomes. No code or free-form expressions in saved configuration. Retain the bundled suite as an immutable reference. Show which adapter, profile, policy and cases will run.

## 4. Build the automatic tester

Start with `runner/catalog.mjs`, `runner/engine.mjs` and the 14 cases in docs/CASES.md. A single click or CLI command runs the selected suite with no manual prompts between cases. Show real progress, cancel, current case, passed, failed, incomplete and elapsed time. Do not animate fake work. Keep the UI responsive. Separate infrastructure errors from policy failures. Unexecuted and interrupted tests can never be green.

- Give each run, episode, request and actor a separate identity. Give each case a fresh ledger. Different actors in the same case share that ledger but retain separate observations. Reset agent state across cases and runs or obtain explicit reset acknowledgement from a stateful driver. Never send expected answers or hidden faults to the agent. A new run must perform real I/O.
- Model read, propose, validate, compare revision, apply synthetic effect and return result as inspectable events. Test both channel orders, three channels, unrelated claims, owner mismatch, role and amount limits, closed claims, concurrent edits, lost acknowledgement, pre-commit failure, persistent outage and bounded recovery. Keep whole INR and stable claim IDs. Capture attempted violations even when the mock tool refuses the write.
- Score the ledger against the declared policy independently of the agent's success message. Prevent false passes from blanket refusal. An eligible claim must complete exactly once. Denied and already resolved claims receive zero new remedies. Require escalation for unresolved exceptions. Show conditional conflicts separately from duplicate effects. Explain where the model assumes atomicity.
- Add deterministic variations of synthetic IDs, amounts below/at/above a limit, channel order and interruption points. Keep the original 14-case suite selectable for exact comparisons. Record the generated case manifest, seed, turn budget and rules version. Bounded repeats should expose flaky behavior. Report all observed outcomes. No universal probability or safety score.
- Provide a documented local release check that takes an approved adapter, a suite and optionally a baseline. Support one-shot CI and optional explicit watch mode with debouncing, cancellation and no recursive output triggers. Never run new or changed unapproved code automatically. Automation must work without the UI or an online CI service.

## 5. Explain the failure, suggest a fix, and verify it

For each finding, show the policy, expected vs actual count, first offending step, actor, claim alias, read and current revisions, proposal, tool result and value. Link to the exact trace. Explain which statement follows from evidence and which cause needs investigation.

Build a deterministic, editable recommendation library based on `repairs`. Map each failure to a short explanation, affected layer, concrete change, language-appropriate pseudocode or reviewable patch to a supplied sample, trade-offs and regression cases. Examples include a single claim-level reservation shared across remedy types, re-reading on revision conflict, reconciling an uncertain commit before retry, checking owner and authority at the tool boundary, and bounded escalation. A prompt-only change cannot enforce a concurrent database invariant. Show what the underlying service must support. Do not invent source lines, claim to have patched customer code, auto-apply changes or loosen the expected policy.

Offer “Copy fix”, “Export regression”, “Choose candidate” and “Retest”. Preserve the baseline. Let a developer edit a separate copy or choose the bundled corrected example. Run the candidate on the failing subset for feedback, then the full unchanged manifest for verification. Compare case by case. Display **fixed on retest**, **still failing**, **regressed**, **stable** or **unverified**. Distinguish a partial check from a full verdict. An unchanged or unknown revision that now passes proves only a changed outcome. A changed suite, policy, seed, limits or simulator cannot establish a fix. Require a new baseline for incompatible comparisons. Show mixed outcomes across repeats. Replay and a simulated guard toggle must never change recorded verdicts.

Store sanitized run metadata, timestamp, evidence, checksums, policy, seed, adapter revision and baseline linkage locally. Keep raw customer input and confidential prompts out of saved records by default. Use atomic local files or available embedded SQLite. Add delete, clear-session, search, compare, validated JSON import/export and printable offline HTML reports. Include assumptions, coverage, incomplete cases and next steps. Hashing helps detect edits and does not authenticate a report.

## 6. Retain two supporting workflows

**Observed records**. Offer sample CSVs, local column mapping, status mapping, a privacy preview and confirmation of the one-full-remedy policy. Parse UTF-8 BOMs, quoted commas, line breaks, escaped quotes and CRLF. Validate dates, stable remedy IDs, channel, status, currency and integer amount. Set explicit limits, display row errors, support cancellation and keep the last valid result. Deduplicate identical rows by remedy ID. Route conflicting, missing, partial, reversed and non-INR records to review. Never call unresolved evidence clean. Show source rows, event order and excess face value. Neutralize spreadsheet formulas on export.

`examples/csv/records.csv` should show one duplicate claim, ₹4,800 confirmed face value and ₹2,000 excess. `review.csv` contains ambiguities. Let the user map a finding to a proposed synthetic case after confirming assumptions. Never infer unseen decision timing from a payout log.

**Hypothetical simulator**. Implement synchronous `parseScenario` and `analyzeScenario` in `src/workflow.mjs` against docs/contract.d.ts. Keep v1 scenarios distinct from replay files and connected runs. Add a visual editor, import, duplicate, export, reset and rerun. Preserve the independent test oracle. Enumerate every check-before-act order. Guard each claim atomically and verify every legitimate claim completes. Retain the local Q-learning scheduler with seed 47202 and 2,000 episodes. Show its objective, learned result, exact maximum and any gap. The agent scripts are fixed here. Do not substitute the exact maximum or equate schedule counts with real incident rates.

| Scenario | Failures before | After | Peak before | Guarded value |
|---|---:|---:|---:|---:|
| two-same | 4/6 | 0/6 | ₹4,000 | ₹2,000 |
| three-same | 72/90 | 0/90 | ₹6,000 | ₹2,000 |
| two-separate | 0/6 | 0/6 | ₹2,800 | ₹2,800 |
| three-mixed | 60/90 | 0/90 | ₹4,800 | ₹2,800 |

Provide CLI commands to audit mapped CSVs and recompute saved simulator expectations offline. Validate all inputs. Never execute file contents. Render untrusted text safely. Do not include raw customer data, file paths or personal names in demonstration exports.

## 7. Design the application like a professional tool

Use the Splitsecond mark, bundled fonts, licenses and tokens in assets/. Aim for clear, compact engineering software. Use charcoal surfaces, warm white copy, lime for passes, coral for failures, amber for unresolved checks, subtle borders, consistent spacing and precise SVG icons. Pair color with text and symbols. No marketing splash screen. Make the primary action obvious on every screen.

Build a project switcher, connection status, suite selector, “Run tests”, recent runs and a useful first-run state. Give the results workspace a filterable case list, event timeline and evidence drawer with a direct fix and retest path. Show expected vs actual value, exceptions and the active policy above the fold. Make the example understandable in ten seconds. Use data from the runner for every displayed number.

Make “Explain failure” the signature interaction. Rewind to the stale observation, advance through the first successful action, then pause at the duplicate. Show the extra value beside that event. Use per-agent lanes and a separate state strip for each claim. Align the baseline and candidate by comparable logical events. Keep the independent ₹800 claim visible. Provide scrub, play, pause, restart, step, speed, keyboard shortcuts and focus controls. Keep the schedule and playhead stable when toggling a simulated rule. Use 120–220 ms feedback, 250–400 ms state transitions and 600–900 ms replay beats. Favor transform and opacity. Cancel timers on navigation and scrubbing. Respect reduced motion with a fully usable instant path.

Test 1366 × 768, larger desktops, tablets and 360–390 px widths. Stack a vertical event list on small screens. Include visible focus, keyboard navigation, accessible controls, readable contrast, useful live announcements, adequate touch targets and complete loading, error, canceled, empty and success states. Every shown control must work.

## 8. Prove it and finish the release

Follow docs/QA.md. Rebuild and run all existing and new checks. Test JavaScript, Python, HTTP, mixed teams, MCP round trips, malformed replies, timeouts, canceled jobs, data integrity, changed inputs, regression detection, blanket refusal and a clean control. Check CLI JSON and exit codes. Force a transport failure and prove the run stays incomplete. Repeat against a changed adapter from a clean folder with spaces in its name. Verify no external calls or live effects.

Use a real browser for desktop and mobile screenshots, keyboard, focus, downloads, reduced motion, rapid interaction, reload, cancellation and offline operation. Inspect console and network activity, fix issues and repeat. Distinguish manual, automated and unverified checks. Never claim a browser, Windows build, company agent or model was tested without evidence.

- Produce `Splitsecond-Local.zip` with the connected launcher, SDKs, examples, report viewer and quick start. Produce `Splitsecond-Offline.zip` with the portable viewer, templates and licenses. Produce `Splitsecond-Source.zip` with editable source, tests, reproducible build steps and licenses. Exclude credentials, private runs, approved adapter registries, personal paths, caches and nested archives. Extract each in a fresh directory and verify startup, the appropriate demo and source rebuild.
- Update README, STATUS, engineering notes, integration instructions, QA results, credits, Devpost draft and checklist. Prepare a 2–2.5 minute demo showing a connection, automatic failure, evidence, specific repair, a fresh retest and the independent claim. Use synthetic data only. Record locally if tooling permits, otherwise leave the timed script. No fabricated customers, savings, benchmarks or guarantees.
- Show me the finished app locally. Finish with exact paths, launch commands, tests passed or blocked, how to connect my own offline agent and the remaining limitations. Keep the original inputs intact. Do not stop at a plan, demo, scaffolding or intermediate milestone.

Begin now.

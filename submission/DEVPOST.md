# Splitsecond

**One-line pitch** — Connect a local AI support agent, test how it handles shared claims and failed tool calls, then verify the fix on the same cases.

Local draft for review. Code and video are prepared locally. No public links or event submission have been created.

## Inspiration

A customer reports one missing order through chat, email and voice. Three agents see the claim as open. A credit, a refund and a replacement can each look reasonable on their own. Together they issue ₹6,000 in face value for one ₹2,000 claim. This is a fictional example of a coordination problem.

## What it does

Splitsecond sends synthetic tickets to a trusted local copy of an agent's decision logic. The runner records proposed actions in a simulated ledger and checks both forbidden outcomes and work that should have completed. An engineer can inspect the exact step that violated the policy, review a rule-based suggestion and run the same suite on a revised candidate.

The reference suite covers 14 cases including conflicting channel decisions, customer mismatch, role limits, unavailable tools, a missing acknowledgement and independent claims. Reports pair the baseline and fresh retest. A team can use exit codes to run checks locally before release.

On the mixed case, replay the two implementations side by side. Email’s second ₹2,000 remedy goes through in the flawed version. At the same turn in the revised version, the ledger blocks the stale write. Follow voice to its independent claim, then check that email reads again and stops. The two traces, their policy and their comparison can travel together in one file for offline review.

The Analysis view connects a violation to its first excess commitment. For repeated trials, Splitsecond uses the [τ-bench pass^k measure](https://arxiv.org/pdf/2406.12045) to show how often a case passed every selected trial. The cases, policies and synthetic results are specific to Splitsecond.

## How it works

Node.js coordinates JavaScript and Python adapters over standard input and output, or an optional HTTP endpoint on the same machine. One program can handle all channels, or the operator can register separate test programs for chat, email and voice. The runner accepts structured proposals and models effects in memory. No hosted judge, external API or production account is required.

A private loopback dashboard shows live progress, per-channel observations and the first offending write. Its rulebook gives reviewable pseudocode and a fresh candidate can run a failing subset and then the unchanged full manifest. A separate local MCP client and stdio server feed synthetic calls to the same ledger. The standalone viewer can inspect saved evidence, review mapped CSV records and explore hypothetical schedules without a server.

The browser simulator uses a small local reinforcement learning scheduler to explore scripted decisions. Exhaustive enumeration independently checks all legal orders in the small model. The connected runner evaluates evidence using explicit policy rules.

## What the example demonstrated

The deliberately flawed program passes 3 of 14 cases. The revised reference program passes 14 of 14. In the mixed case, the simulated value falls from ₹4,800 to ₹2,800 and the independent ₹800 claim still resolves. These are reproducible results for bundled deterministic examples. They do not measure customer savings or the reliability of a production model.

## What was difficult

Replaying an old trace can make a proposed policy look better even if the agent hasn't changed. We keep the first report, invoke the candidate again and compare the same case definitions. A second challenge is that preventing every action would appear safe. The control cases require legitimate work to finish.

## Limits and next step

The mock tool assumes a specific revision check and remedy policy. Companies need a compatible test adapter and their own isolated environment. Stdio programs run as the local user. Hard isolation and external MCP clients remain unverified. The release includes named profiles, deterministic variations, repeated cases and a local watch command. The next validation step is an engineer-led trial with one anonymized, locally reproduced workflow.

## Tools and credits

ChatGPT and Codex helped prepare the kit and implement the application. It uses Node.js, JavaScript, Python, HTML, CSS, SVG, local Space Grotesk and DM Mono subsets, plus preparation tools listed in [CREDITS.md](../CREDITS.md). Chrome supplied browser QA and local captioned video capture. No hosted API or package manager is required. All included tickets are fictional.

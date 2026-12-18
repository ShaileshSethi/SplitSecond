# Product design · show where the decision changed

Design for an engineer who has ten minutes to decide whether a support-agent change is ready for another round of testing. The interface should answer three questions quickly. Which program ran? Which decision broke the policy? Did the candidate improve without dropping valid claims?

## First run

Offer “Try example” and “Connect agent”. Show the active project, offline state and where evidence is stored. Label examples explicitly. A short setup wizard explains the decision-only adapter, lets the operator choose a pre-approved profile, tests one synthetic turn and previews suite scope. Include a copyable, working CLI command for headless use. “Ready” only means a valid reply was received.

## Core screens

| Screen | What the engineer sees | Primary action |
|---|---|---|
| Agents | Single or team routing, revision, last preflight, trust and reset status | Check connection |
| Suite | Policy, case names, fault, expected ledger, seed, turn budget | Run tests |
| Running | Actual completions, elapsed time, current actor and errors | Cancel |
| Results | Failed, passed, incomplete and regressed cases. Filterable list with first failure selected | Explain failure |
| Finding | Trace, actor, claim, proposed action, revisions, tool response, evidence and likely repair | Copy fix |
| Retest | Reviewed candidate, locked baseline, manifest compatibility and rerun scope | Retest all |
| History | Paired results, revisions, assumptions, share preview and retention controls | Export report |

Keep observed records and scripted simulations reachable from secondary navigation. Never style “Replay” as a successful retest.

## The interaction worth recording

Use a single column with one run summary above the selected case. Clicking a count opens the matching cases. The case title opens the full list with search and filters. Keep issued and expected amounts together above the map or timeline. Place the verdict and actions below playback. Show evidence on request and provide a direct link to the fix on failures. Keep export and agent switching under Run options. On smaller screens, move navigation into the workspace menu. On phones place playback above the diagram and use a vertical list in Timeline.

Use the overview tiles as direct links to cases. A paired run adds a baseline row and a Compare control. In the paired replay, show each decision and both claim ledgers together. Keep the main replay cursor unchanged. Below the map, distinguish the run verdict from the selected case. Let the reader choose a coverage bar, filter the result table and return to the selected evidence. Keep the downloadable review scoped to the whole run.

Select “Chat and email see the same open claim”. Label initial snapshots for both agents. The first action changes revision 1 to 2. The next action still refers to the old view. Pause at that action and put the excess beside it. On the candidate run, show the conflicting revision, inspection and stop. Match by actor and claim instead of forcing equal step counts. In the mixed case, show the separate ₹800 claim completing in both runs.

Allow start, pause, scrub, restart, speed selection and one-step keyboard control. Keep focus visible. Animate controls for 120–220 ms, state transitions for 250–400 ms and replay steps for 600–900 ms. Use transforms and opacity. Clear timers on navigation, input or cancellation. Reduced motion should give an immediate, equally understandable state change.

## Visual system

Use [the project tokens](../assets/brand/tokens.json), [the mark](../assets/brand/mark.svg), Space Grotesk Bold for titles, DM Mono for metadata and a legible system face for body text. Use flat charcoal surfaces, warm white text and orange for actions, current selections and keyboard focus. Reserve green for successful checks, coral for failures and amber for incomplete results. Identify chat, email and voice with a speech bubble, envelope and headset alongside their channel names. Keep borders neutral and avoid luminous effects. Use tabular figures, clear row separators, visible units and restrained iconography. Pair every color with a word or symbol.

## Agent flow

The initial snapshot and every later turn come from the chosen case. Each illustrated channel shows its latest visible event. The amount in each claim includes only commits up through the selected step. Click an actor to inspect its role and observations, a claim to check its final count, or an event label to seek in the trace. The case header keeps the final verdict in view during playback. A separate timeline shows intermediate steps, including recovery from a stale write.

Use the same folded orange channel symbols for setup, progress and replay. Give each incoming wire its own terminal. Each claim stack shows a dash while pending, a check when the count is met and an exclamation for excess or missing work. Maintain a common scale across claim bars for the selected case. Keep the repeat chart and method notes inside Analysis.

The header contains navigation, connection status and session controls. The progress screen highlights a channel only when the local runner reports an active actor. The agent map highlights the selected replay event in orange. The diagram and replay work with reduced motion. Optional sound cues use local oscillators after an explicit click on the speaker. They start muted on every load.

## Honest product copy

- “14 cases passed under Returns policy v2” describes a defined test.
- “Synthetic value issued” describes a simulated remedy. Leave financial loss to the company's reconciliation process.
- “No reply from email. 8 cases untested.” Keep incomplete findings visible.
- “This saved trace can be replayed. Connect an approved candidate to verify changes.”
- “Guard enabled in simulation.” No control in the simulator changes a real agent.

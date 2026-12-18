# Engineering notes · 1.0

## Claim monitor and repeat consistency

The monitor scans committed events, records the first excess and checks its totals against the effect list. Completion is scored only at episode end. The report and dashboard recompute pass^k from the same validated manifest. A complete suite with equal trial counts is required. The curve is descriptive and cannot override release gates or establish a revision change. These are derived values. There is no change to the run, replay or turn schemas. See [Methods](METHODS.md).

## Paired review and export

`reviewRun` recomputes the case differences from validated runs. A linked comparison must match the baseline ID, digest and every recomputed change, including prior amounts, findings and revision identity. Missing or inconsistent evidence leaves just the current run visible. Operator-selected manual pairs can show differences, with improvements left unverified. These checks detect inconsistency. They cannot authenticate an imported file.

`splitsecond.pair/1` is a viewer envelope containing exactly `format`, `baseline` and `retest`. The latter two are complete `splitsecond.run/3` objects. The viewer independently validates both, verifies the linkage and checks for conflicting session IDs before adding either. It never saves imported evidence as an approved run or uses it to select adapters.

The comparison cursor merges decisions by turn and actor in manifest order. An absent action leaves that side's ledger unchanged. Each side becomes complete at its own last event, unless interrupted. A count remains pending until then, except for an excess which is already irreversible. The first change in result or issued value is the initial selection. With identical outcomes, the viewer selects the first differing proposal or observation, falling back to the first step.

Policy areas group reference and generated case identifiers. Unrecognized cases use a separate custom group. Counts describe trials in the run, including repeats. They do not measure the fraction of all possible behaviors covered. Search and pagination act only on the display. The brief includes the entire run, suite identity, risk counts, adapter digests and assumptions. It omits raw turns and local executable paths. Keep the JSON for reconstruction.

## Evidence boundaries

A connected run is `splitsecond.run/3`. Its manifest includes role policies, amounts, ordered actors, expected counts and scheduled faults. The stable comparison signature covers protocol, simulator rules, seed, turn limit, deadline, definition and expanded manifest. A candidate always performs fresh I/O. The baseline digest and ID stay linked. Run IDs, episodes and request IDs are independent. Actor IDs are scoped by episode. Stdio creates a new process per actor. Loopback services acknowledge each episode. Readiness checks are independent from scoring.

Only fixed synthetic tickets are sent. The planner sees a private observation, prior result, budget and explicit policy. Hidden faults and required counts remain inside the harness. Actors alternate for up to the turn budget. The weak tool accepts stale unconditional proposals, while a conditional write atomically checks current revision and open state. A lost receipt exposes unknown to the actor. A rejected violation still counts. See [cases](CASES.md).

Each event records the pre-action observation, current revision, proposal, condition, tool outcome and issued value. Owner and claim mismatches are normalized to booleans. Raw prompts, arbitrary agent strings, local paths, model logs and response bodies are excluded. The run contains a profile name, synthetic aliases, entry digests and dates. Choose non-sensitive profile names. History writes use an exclusive lock and same-directory temporary file rename. Keep private directories access controlled.

Imported evidence is limited to 12 MiB, checked with SHA-256 and replayed through the deterministic ledger. Recomputed manifests, normalized events, claims, findings, totals, actor bindings and MCP receipts must match. A checksum cannot prove origin. Comparison claims inside a lone saved file are historical assertions. Only a fresh candidate can verify a change. Output with a different deadline, simulator, rules, seed or configuration requires a new baseline. Older v2 HTML reports remain readable separately. Their JSON cannot be promoted to v3.

`splitsecond.decisions/1` replays a bounded sequence of actor IDs and typed proposals for one reference case. Use examples/decisions.json as the shape. Missing decisions produce incomplete evidence. A historical replay cannot launch an agent, supply a path or become a comparison baseline. `splitsecond.regression/1` contains a failing fixture, findings and the parent definition for engineering review. Use the full exported suite for release verification.

## Observed records

```sh
node tools/audit.mjs csv examples/csv/records.csv --one-full-remedy
node tools/audit.mjs csv input.csv --one-full-remedy mapping.json
node tools/audit.mjs simulate fixtures/valid/three-mixed.json
node tools/audit.mjs simulate replay.json
```

The CSV mapping is exported from Records. Header names must be unique. Map the nine required columns once each. Confirm distinct confirmed and reversed codes. Limits are 2 MiB UTF-8, 10,000 records, 64 columns and 2,048 characters per cell. Timestamps require ISO date, time with seconds and a timezone. IDs use 1–64 letters, numbers, dots, hyphens or underscores, beginning with an alphanumeric character. Use whole INR, known channels and canonical action names.

Conflicting remedy IDs quarantine all their rows. Identical mapped rows count once with each source row retained. Contradictory claim values, partial, non-INR, reversed and invalid records go to review. Confirmed events sort by instant then source record. Equal times do not establish precedence. Excess sums full confirmed remedies beyond the first per claim. Export prefixes formula-like cells and quotes fields. Review exports still contain mapped identifiers. A proposed scenario only uses anonymous aliases, values, channels and actions after explicit user confirmation. Audit exits 0 for resolved non-duplicate input, 1 for duplicates, 2 for invalid input and 3 for unresolved review.

## Hypothetical scheduler

The v1 [scenario](contract.d.ts) is validated against the local [constraints](../fixtures/README.md). Each actor checks once then acts once. Each order preserves those two events for every agent. Two actors have six schedules. Three have ninety. The unguarded action trusts the old observation. The guarded action checks and settles one claim indivisibly. Previously closed observations skip. Each guarded outcome must finish exactly once per claim. All values are synthetic face values.

Tabular Q-learning uses seed 47202, 2,000 episodes, learning rate 0.28, discount 0.97 and exploration falling from 0.8 toward 0.1. The state includes each actor’s phase and every claim count. One extra resolution earns one point. The greedy trace is compared with the enumerated maximum. The learner never receives the enumerator’s result. Counts are exhaustive only within the model and cannot predict incident rates.

`splitsecond.replay/1` includes a validated scenario, order, atomic policy version and both outcomes. Imports recompute both and reject differences. JSON input limit is 64 KiB. Replay and guard toggles never alter saved test evidence. `tests/oracle.mjs` stays independent of application code.

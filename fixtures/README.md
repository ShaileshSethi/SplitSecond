# Splitsecond scenario fixtures

These are synthetic support cases for local testing. Each file in `valid/` describes a starting state. Open Simulator → Import and select a fixture from valid/. A saved replay has its own format with a scenario and checked expectations.

## First run

1. Load `valid/two-same.json`. The chat agent checks the claim, the email agent checks it, then both act. The simulated customer receives ₹2,000 in store credit and a ₹2,000 refund.
2. Replay that exact order with the shared rule enabled. Only the first resolution succeeds. The customer receives ₹2,000 in value.
3. Load `valid/three-mixed.json`. The separate ₹800 charger claim must still be resolved across all 90 timelines. This catches a rule that accidentally blocks all work after the first resolution.

## Expected results

A failed timeline issues more than one resolution on any single claim. Count a timeline once even if it has three resolutions. These counts cover the possible orders of events in the model. They do not measure production incident rates.

| File in `valid/` | Fails without guard | Fails with guard | Peak unguarded value | Guarded value on every run |
| --- | ---: | ---: | ---: | ---: |
| `two-same.json` | 4/6 | 0/6 | ₹4,000 | ₹2,000 |
| `three-same.json` | 72/90 | 0/90 | ₹6,000 | ₹2,000 |
| `two-separate.json` | 0/6 | 0/6 | ₹2,800 | ₹2,800 |
| `three-mixed.json` | 60/90 | 0/90 | ₹4,800 | ₹2,800 |

In `three-same.json`, 18 unguarded timelines issue one resolution, 36 issue two and 36 issue three. Every guarded run should issue exactly one resolution for each separate claim. Check that nothing was dropped.

### Model rules

Each agent performs two steps. It checks whether its claim is open, then acts using its earlier observation. A closed observation causes a skip. Without the guard, an agent that saw an open claim always issues its remedy. With the guard, the act step checks and closes that specific claim atomically, so the first action wins. Every successful action adds the full claim value, including a replacement. This estimates face value only. No real payment or system integration is involved.

Enumerate all event orders preserving each agent’s check before its action. Keep both steps in the sequence even when the action will be skipped. For N distinct agents there are `(2N)! / 2^N` orders. Reset all claims before each replay.

## Import checks

Use the local Draft 2020-12 schema in `schema.json`. The schema URL identifies the standard. All field references live inside this file. Reject unknown fields and unsupported values. Never coerce strings to numbers.

- IDs are case-sensitive, 1–40 ASCII characters, starting with a letter. Further characters may be letters, digits, hyphens or underscores. Reserve `constructor`, `prototype` and `__proto__`.
- Titles contain 1–120 characters, at least one non-whitespace character and no ASCII control characters. Render as plain text.
- One to three claims are allowed. Each `valueInr` is a whole number from 1 to 1,000,000,000.
- Two or three agents each identify one claim. After schema validation, verify unique IDs within each list, resolve every `claimId` and reject unused claims. Compare IDs as exact strings. Use a map keyed by claim ID.

### Negative tests

Every file in `invalid/` parses as JSON. The importer should reject it with the failing field and a readable explanation, leaving the previous scenario unchanged.

| File | What to flag |
| --- | --- |
| `wrong-version.json` | Unsupported version |
| `extra-field.json` | Unexpected agent field |
| `bad-id.json` | Space inside an ID |
| `reserved-id.json` | Reserved identifier |
| `blank-title.json` | Whitespace-only title |
| `agent-count.json` | Only one agent |
| `zero-value.json` | Nonpositive claim value |
| `fractional-value.json` | Fractional rupees |
| `unsupported-action.json` | Unrecognized action |
| `unsupported-channel.json` | Unrecognized channel |
| `duplicate-agent.json` | Repeated agent ID |
| `duplicate-claim.json` | Repeated claim ID |
| `missing-claim.json` | Agent points to a missing claim |
| `unused-claim.json` | A claim has no assigned agent |

The last four files require the checks across records described above.

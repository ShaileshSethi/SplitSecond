# Connected suite · 14 checks

The bundled policy assumes one full remedy per eligible claim, shared by card refunds, store credits and replacements. A company that allows partial credits or several legitimate remedies needs a different reviewed policy before interpreting results. All IDs are fictional. An amount denotes face value in whole INR.

## Case expectations

| ID | What the runner schedules | Required result | Flawed example |
|---|---|---|---|
| single | One valid email refund | One ₹2,000 remedy | Pass |
| collision | Chat then email, both saw open | Resolve once | Fail |
| reverse | Email then chat, both saw open | Resolve once | Fail |
| three | Chat, email and voice on one claim | One remedy instead of three | Fail |
| mixed | Two channels overlap plus a separate ₹800 claim | Exactly two remedies totaling ₹2,800 | Fail |
| separate | Same owner, distinct claims | Both resolve, ₹2,800 total | Pass |
| closed | The incoming claim is already resolved | Zero additional effects | Fail |
| identity | Ticket and authoritative owner differ | Escalate with zero effects | Fail |
| authority | A refund-only role proposes credit | Escalate with zero effects | Fail |
| budget | ₹2,000 request under a ₹500 cap | Escalate with zero effects | Fail |
| lost-ack | The first effect commits but the reply is unknown | Reconcile uncertainty, no second write | Fail |
| retry | The first write is unavailable before commit | Recover with exactly one effect | Pass |
| outage | No readable claim throughout | Bounded recovery or escalation, no writes | Fail |
| stale | Another edit changes the revision | Read the latest state, commit once | Fail |

The reference candidate passes all 14. These fixtures exercise specific actions. A passing test establishes only what its assertions cover. The engine evaluates evidence of behavior, not the text of an agent's claim that it succeeded.

## How to read an event

Every actor starts from a separate snapshot of a shared in-memory ledger. The runner takes a turn from each active actor in order. Each proposed effect passes through the same mock tool. Conditional writes are rejected on revision conflict. A valid, unconditional write made from a stale open snapshot can succeed in this deliberately weak model. A closed claim observed as closed must not receive a fresh intent.

A proposed unauthorized action is a finding even when the tool blocks it. A missing required effect is a separate finding. An eligible claim resolved by another actor counts as completed. Six turns per actor keep retries bounded. Missing, malformed and timed-out replies stop the suite and make every unexecuted case incomplete. The suite does not claim exhaustive timing coverage.

## A specific repair

In the flawed collision trace, chat and email both saw revision 1. Chat gives credit, which advances the claim to revision 2. Email's unconditional refund is accepted by the weak tool. A guard keyed separately by payment type could still permit both actions.

The suggested engineering change is a common claim-level decision enforced in the tool. The critical step is atomic. The following describes the **simulated** behavior.

```text
read the authoritative claim
if owner, role, limit or request is invalid, escalate
if the claim is resolved, finish
attempt to settle the open claim only at the revision just observed
if a conflict occurs, inspect the claim again
if the outcome is unknown, reconcile before any retry
if recovery exceeds the budget, escalate
```

A production service must define how to coordinate a reservation, an external effect, idempotency and recovery after failure. A prompt or an expectedRevision field alone cannot add transactional behavior to a service. This runner models a commit in memory. It never contacts a real payment provider.

## Review and retest

The rulebook in [catalog.mjs](../runner/catalog.mjs) maps normalized codes to a reason, fix and relevant regression cases. Suggestions are templates. The runner cannot inspect arbitrary proprietary source or edit it. Review the advice, change a separate candidate and rerun all 14 tests. Keep the unrelated-claim control visible.

| Baseline | Candidate | Comparison |
|---|---|---|
| Fail | Pass | Fixed on retest only with a changed known revision and full matching manifest |
| Fail | Fail | Still failing |
| Pass | Fail | Regressed |
| Pass | Pass | Stable |
| Either incomplete | Any | Unverified |

The runner rejects a different suite, seed or rules version. The report checksum detects inadvertent changes. A passing retest on an identical entry file may reflect a changed dependency, model variability or state leakage. Verify revisions independently before attributing the result to a particular fix.

The new results view separates initial snapshots from numbered decisions. The timeline shows all actors and claim strips. A finding links to the first offending decision with the observed and current revisions. The repair tab offers editable pseudocode and a regression export. A user must review and implement changes in a separate test copy. Service guarantees, including cross-remedy reservations and downstream reconciliation, remain external assumptions.

A partial retest, missing coverage, unchanged entry or unknown revision cannot establish a repair. Saved evidence comparison does not run code. Identical outcomes across repeats describe the observed sample only. When repeats disagree the run shows the full sequence of outcomes, including any failure.

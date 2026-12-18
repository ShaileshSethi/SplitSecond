# Splitsecond · First user tests

**Decision to make** — Does a developer responsible for support automation have a repeated problem this tool can reproduce? The prototype is designed for synthetic cases. Keep customer records, chats, payment data and credentials out of the test.

## Recruit two different groups

- Ask two GNDU builders to try the interface. Use their feedback to improve the demo.
- Aim for three people who operate returns or maintain support automation across multiple channels, ideally from different teams. Ask a local online retailer or a founder in your network who owns this workflow. Keep these interviews separate from student usability tests.

Suggested invitation

> I’m testing a small offline tool for customer support workflows. Could you spare 15 minutes to walk me through how your team handles a case that reaches more than one channel? We’ll use invented data. I won’t need any customer records or system access.

## Run a 15-minute session

**Minutes 0–6 · Learn the current process first**

Ask permission to keep anonymous notes. Use a participant code such as P01 in [interviews.csv](interviews.csv). Record a paraphrase unless they explicitly approve a quotation.

1. Walk me through the last return that came in through two channels. What happened?
2. How did the second person or system know what the first had done?
3. What outcomes can a customer legitimately receive together? Who sets that rule?
4. When was the last time the process surprised you, if ever? What did you check and how long did it take?
5. How do you check for this when something changes? What already works well?

**Minutes 6–12 · Observe the prototype**

Use the supplied synthetic example. Ask the participant to identify which program is being tested. Run the suite and ask them to explain the first duplicate from the trace. Show the recommendation and have them point to where the enforcement belongs. Ask them to choose the candidate and explain which evidence proves it was called again.

Use the separate ₹800 claim as a control. Ask what would happen if an engineer blocked every request. Ask the participant how they could expose a test-only decision function in their own stack, what would have to be disabled and whether a pre-release check would fit their process. Do not ask for code, access, credentials or actual tickets.

**Minutes 12–15 · Check for a next step**

Ask what the demo misses, who would decide to adopt a tool like this, and what they would use instead. Offer a second session with a fictional version of a case they choose. Record the next step they actually agree to, including a decline.

## Decide what to build

Use these thresholds as a planning aid for a small pilot. Report raw counts and participant roles.

- **Usability** — Aim for both student testers to find and explain the duplicate within 90 seconds without a hint. If either misses it, improve the timeline and retest.
- **Demand** — Continue toward release automation if two operators describe a concrete recurring issue and one agrees to try a second case. If their existing tools already handle it, investigate the gaps they identify before adding features.
- **Pricing** — Record existing testing costs and the buyer's approval process. Treat interest, a booked pilot and a paid order as different levels of evidence.

## Check before recording the demo

| Claim | Evidence to collect |
|---|---|
| Works offline | Use a fresh checkout with internet access disabled. Execute the stdio demo, open both reports and verify the portable simulator separately. |
| A real adapter can connect | Have a developer wrap a new trusted dry-run policy and record the time to first valid decision, blockers and unsupported features. |
| Retest checks a new decision | Compare fresh run IDs, the identical suite hash, changed adapter revisions and the normalized traces. Preserve cases that still fail. |
| Correct under the stated policy | For two agents on one claim, verify 4 of 6 orderings fail. For three on one claim, verify 72 of 90 fail. With the rule on, each claim must receive exactly one remedy. |
| Protects legitimate outcomes | After v1 imports work, verify two different claims pass all six orderings. Confirm both claims get their expected remedy. A system that blocks every action fails this check. |
| Learns useful timing | Record seed, training episodes and learned value. Compare against the exhaustive maximum. For a stronger claim, compare with random search at the same evaluation budget across unseen cases and multiple seeds. |
| Saves time | Use matched cases with and without the tool. Alternate which method participants try first. Report time and correctness together, including misses. |

Keep completed interview notes private. Submit only anonymized summaries you have permission to share.

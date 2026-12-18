# How Splitsecond evaluates an agent

Open **Tests → Analysis**. The top section explains the final outcome of the selected case. Select the first excess or blocked write to go straight to the decision. During replay, select a claim to inspect its count at that step. The case badge always describes the recorded outcome.

## 1. Count effects as events arrive

**Research basis.** Bauer, Leucker and Schallhart describe a three-valued monitor for observations whose future is unknown. A violation is conclusive when no continuation could satisfy the property. See [Runtime Verification for LTL and TLTL, ACM TOSEM 20(4), 2011, Definition 3.1 and Remark 3.2](https://christian.schallhart.net/publications/2011--tosem--runtime-verification-for-ltl-and-tltl.pdf).

**Adaptation.** Splitsecond specializes that idea to a bounded episode with an explicit end. Each claim has a required number of new remedies, zero or one. For a trace prefix, count successful commits to the claim, including commits whose replies were lost. Each commit is permanent in the synthetic ledger. Ignore reads, rejected proposals and conditional conflicts for this count.

| Condition, evaluated in order | Claim state | Interpretation |
|---|---|---|
| Count exceeds the requirement | Excess | Violated. Retain the first decision that crossed the limit. |
| No complete end has been observed | Pending | Undecided. Even a matching count could still change. |
| Final count is below the requirement | Missing | Violated. Required work was left undone. |
| Final count equals the requirement | Count met | The count obligation was satisfied. |

The two violation labels give one logical verdict with two explanations. Once excess is observed, future counts can only stay the same or increase. Missing work can still be completed until the episode ends. This argument depends on nonnegative, irreversible commitments. It does not cover reversals, partial payments, eventual settlement or a service that can commit after the experiment ends.

**Other policy checks remain separate.** The runner checks ownership, the requested action and amount, role permissions, amount limits, stale writes, uncertainty, escalation and bounded completion. A rejected attempt can fail policy even when zero payments were required and zero committed. A transport failure makes the case incomplete, even when the prefix already contains a known excess. The monitor scans events independently of the ledger counters and checks their counts and totals agree before a result is returned. With E events and C claims it takes O(E + C) expected time and O(C) extra space.

**Example.** Chat and email both see revision 1 of the same open claim. Chat issues ₹2,000 and advances it to revision 2. An unconditional email refund creates the first excess at decision 2. The candidate supplies revision 1, so the synthetic service rejects the second write. Email reads again and stops. A separate voice claim still receives ₹800. The before and after bars in Analysis share one scale across the selected case.

The effect-based check also addresses a failure studied by Li in [Where Does Exactly-Once Live? (2026 preprint)](https://www.microsoft.com/en-us/research/publication/where-does-exactly-once-live-model-harness-and-tool-contract-effects-on-duplicate-side-effects-in-llm-agents/). Losing a reply can leave a committed effect behind. In this model a fresh inspection reveals that effect immediately. An external service would need its own atomic reservation and recovery contract.

## 2. Measure consistency across repeated trials

**Research basis.** Yao, Shinn, Razavi and Narasimhan introduce pass^k in [τ-bench, section 3, pp. 4–5 (2024)](https://arxiv.org/pdf/2406.12045). Splitsecond uses the same combinations formula with its own task definition and verdict rules. It does not run the τ-bench datasets, simulated users or language models.

In Local, choose **Analysis → Set up three trials**, review the outcomes, save the draft and choose the trusted adapter in **Agents**. For other trial counts set **Repeats** in Suites. Changing the number of trials creates a different manifest and requires a new baseline. A retest locks the approved manifest. Historical decisions, subsets, missing trials and incomplete runs receive no consistency score.

For T distinct cases and n trials per case, let cᵢ count the passing trials of case i. For each k from 1 through n, compute

    pass^k = (1 / T) × Σᵢ choose(cᵢ, k) / choose(n, k)

Here choose(c, k) counts the subsets of size k and is zero when c < k. The numerator counts same-case groups in which every selected trial passed. Cases receive equal weight. The last row counts cases that passed every trial. A single run displays its observed results only.

**Worked example.** If two cases pass 2/3 and 3/3 times, then pass¹ is 5/6, pass² is 4/6 and pass³ is 1/2. The inconsistent case had one successful pair among three possible pairs. No trial is dropped for failing. The groups overlap and are not independent samples. Repeated deterministic adapters may behave identically on every trial. Read the values as observed consistency on the reviewed inputs. Inferring a probability for future behavior would require additional sampling assumptions.

## 3. Reproduce the checks

From the expanded Local or Source directory with Node.js 20+, run `node tools/check-repeats.mjs`. This launches only the two bundled, pinned JavaScript test adapters. It runs the 14 reference cases plus 12 variations at seed 47202 three times per adapter, checks the digest link to the baseline and reconstructs the evidence. It bypasses dashboard history. In Source, `node --test tests/analysis.test.mjs` independently enumerates trial subsets for all 62 binary patterns of length one through five and checks interruptions, mixed outcomes, missing work, stale writes and lost replies.

| Local synthetic experiment | Episodes passed | Cases passing all three trials | Incomplete |
|---|---:|---:|---:|
| Flawed teaching policy | 27 / 78 | 9 / 26 | 0 |
| Corrected teaching policy | 78 / 78 | 26 / 26 | 0 |

The examples are deterministic and the cases were developed alongside them. These results are regression evidence, with no claim of generalization to an unseen agent, live business system or production workload.

**Implementation guide.** `runner/analysis.mjs` computes the monitor and consistency curve. `runner/ledger.mjs` scores each episode. `src/insights.js` presents the evidence. The portable viewer recomputes the same metrics on validated evidence. Derived metrics never change stored outcomes or verify a repair.

## 4. Scope of learning

The separate Simulator uses tabular [Q-learning (Watkins and Dayan, 1992)](https://doi.org/10.1007/BF00992698) to choose which scripted channel advances next. Its reward is one per extra remedy. It trains locally for 2,000 episodes with seed 47202 and compares the greedy result with exhaustive scheduling. The learned policy controls the simulated order only. A connected agent supplies its own decisions, and the runner checks them against the synthetic service. A fresh invocation on the unchanged suite is required for a verified fix.

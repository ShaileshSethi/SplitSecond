# Splitsecond · Evidence for the pitch

Research checked on 17 December 2026. Follow the links to the underlying work. The experiment itself runs offline.

**The question** — Can a team see how two support agents each authorize a full remedy for the same claim, then keep a test that catches the mistake next time?

## What we know

| Source | What it supports | Limit |
|---|---|---|
| [CoAgent, 2026 preprint](https://arxiv.org/abs/2606.15376) | Agents sharing live data can make individually reasonable decisions that produce an inconsistent combined result. | The authors studied concurrency control. Their work does not estimate refund losses. |
| [Microsoft Research, LIMBO](https://www.microsoft.com/en-us/research/publication/where-does-exactly-once-live-model-harness-and-tool-contract-effects-on-duplicate-side-effects-in-llm-agents/) | In a 25,930-episode study of tool failures, agents reported success in 90% **of episodes that had a duplicated effect**. Check what changed in the ledger. | The 90% describes that subset alone. The study concerns delivery faults and retries. Splitsecond models concurrent channels. |
| [Tacnode, multiple agents on one account](https://tacnode.io/post/one-customer-multiple-ai-agents) | A worked example explains how separate channels can act on stale information. A shared transcript alone cannot enforce the policy. | This is a vendor illustration. Neither an incident count nor an estimate of prevalence is supplied. |

## What teams can already use

| Alternative | Existing capability | A useful question for a buyer |
|---|---|---|
| [Hue](https://www.ycombinator.com/companies/hue) | Stateful copies of business applications for testing agents. | When is a full application replica worth setting up? |
| [EnterpriseSim, 2026 preprint](https://arxiv.org/abs/2612.01881) | A PostgreSQL environment with concurrent workers, state checks and reproducible replay. | Which cases could your team reproduce from a small, local file? |
| [TraceFix](https://github.com/Sensing-And-Reasoning/TraceFix) | Formal checks and repair of multi-agent coordination protocols using TLA+. | Who would own a formal model of the policy? |
| [agent-crashtest 0.6.1](https://pypi.org/project/agent-crashtest/0.6.1/) | Simulates faults and retries around one refund tool. | How do you test a refund and a store credit issued by different tools? |

**Product hypothesis** — An engineer responsible for automated returns may want a local release check that runs multiple decision programs against the same fictional claim, explains a broken rule, then compares a new candidate. Test whether an engineer can connect a dry-run adapter and find a missed failure soon enough to use the tool on the next release. The sources above do not establish willingness to pay, novelty or market size.

## Lessons from verified winners at other events

| Result | What to borrow |
|---|---|
| [Copyhold · Agentware 2026, first place](https://www.agentwarehack.com/winners/) | Judges praised the live run and visible safeguards. Show the exact moment the second remedy gets blocked. |
| [AegisFlow · DevNetwork 2026, overall winner](https://devpost.com/software/aegisflow-e1vp3b) | The builder varied a document to change the verdict. Change a claim ID so two legitimate remedies pass. |
| [MAYDAY RECON · Syndicate by Maximor, Track 1 award](https://devpost.com/software/mayday-recon) | Check the final ledger independently of agent success messages. |

[GenHacks](https://genhacks-open.devpost.com/) weights impact, execution, creativity and presentation equally. Treat the three examples as design references. Each was judged under its own rules.

## How to describe the two modes

In the connected runner a local program receives each ticket and chooses a proposal. Policy checks evaluate the resulting mock ledger. The supplied programs are deliberately simple reference policies. A customer can supply an offline model-backed adapter. Results from these reference programs cannot establish the behavior of that model. The repair suggestions are curated rules, and retesting invokes the candidate again.

In the separate browser simulator the support channels follow scripted steps. A local reinforcement learning agent chooses the order of those steps and earns a reward for extra resolutions. Separately, exhaustive enumeration counts every legal ordering in the small model. This count is the baseline for checking the learned replay. At this scale, enumeration alone can find the worst case. Any claim that learning improves search needs a measured comparison on harder cases.

Report simulated **face value issued**, since a replacement's retail price can differ from the merchant's cost. The shared rule combines checking and claiming in one model step. Real processing can fail between a reservation and a payout. Proving production safety would require separate testing of retries, failures and recovery.

See [the validation plan](VALIDATION.md) before reporting customer evidence.

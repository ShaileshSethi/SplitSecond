# Splitsecond · 90-second judge walkthrough

Use the static viewer or open `index.html`. Leave the default saved example selected. All values refer to simulated claims.

| Time | Action | What to say |
|---|---|---|
| 0:00–0:10 | Show Channel collision | Chat issued credit and email refunded the same ₹2,000 claim. The deliberately flawed agent passed only three of fourteen checks. |
| 0:10–0:22 | Try the collision | When chat finishes first, email sees a closed claim and skips the refund. |
| 0:22–0:34 | Move email’s check earlier | Both agents now see an open claim. One timing change creates a second payout. Four of six possible orders have this problem. |
| 0:34–0:46 | Turn on protection | The service checks the revision and claims the remedy in one operation. Email’s stale request is blocked. All six orders now issue just one remedy. |
| 0:46–0:59 | See the tested fix | We have left the simulation. These are two saved runs. At decision two, the corrected email agent requests a conditional refund. It adds zero. |
| 0:59–1:11 | Check the second claim | Voice still issues the required ₹800 replacement on C-7754. A policy that denied every request would fail this control. |
| 1:11–1:20 | Step to decisions four and five | Email refreshes and finishes. The total changes from ₹4,800 to ₹2,800. The replacement is unchanged. |
| 1:20–1:30 | Close Compare, open Agents | Run a trusted local planner, review the failing decision, change a separate candidate and retest the same suite. Only a fresh connected run tests your code. |

The team video uses a separate 5/14 baseline. Open **Workspace menu → Flawed email only** to match it. The default single-policy walkthrough starts at 3/14. Both saved retests reach 14/14. The service models conditional writes in memory. A production service would need to provide that guarantee.

## Earlier captioned demo

The local file `recordings/Splitsecond-showcase.webm` is separate from the ZIPs. It runs 135 seconds, 1440 × 1010, with visible captions and no audio. It shows actual fresh adapter calls on fictional tickets. Paths were hidden during capture. Reproduce from Source with desktop Chrome, `node tools/record.mjs` and `node tests/playback.mjs`. The recording command replaces the showcase take and leaves earlier demos intact.

| Time | Picture and narration |
|---|---|
| 0:00–0:11 | Show the labeled saved example and open Agents. Two channels see a shared claim. Why are there two full remedies? |
| 0:11–0:22 | Check the decision-only adapter. Readiness shows that each channel replies. It says nothing about policy correctness. |
| 0:22–0:35 | Launch all 14 cases. Three pass, eleven fail. Rewind the collision. |
| 0:35–0:49 | Chat and email both read revision one. Chat commits credit. Email uses the old observation and refunds another ₹2,000. Analysis links to the first excess. |
| 0:49–1:02 | Review the claim-level reservation. Check open state and revision atomically across remedy types. The service has to provide that operation. |
| 1:02–1:16 | Select the separate corrected adapter. Test only failures first. Partial feedback cannot verify the release. |
| 1:16–1:30 | Retest all on the same policy, manifest and limits. Fresh processes yield new evidence. |
| 1:30–1:44 | Eleven fixed on retest, three stable. The conditional write conflicts. Email reads again and stops. |
| 1:44–1:58 | Mixed claims still resolves the separate ₹800 request. Compare the committed refund with the blocked write on the same turn. Synthetic issued value changes from ₹4,800 to ₹2,800. |
| 1:58–2:15 | Review policy coverage and the searchable case list. Export evidence. Only the actual example runs and modeled service are covered. |

Keep the results specific to the recorded take. No customers, savings, real payments, production guarantee or automatic source patch are implied.

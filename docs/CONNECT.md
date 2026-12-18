# Connect a company agent

Splitsecond asks the agent what it would do next. The runner evaluates that answer in memory. No real refund, credit or shipment is needed. A developer must expose the agent's decision step through a small adapter and disconnect its usual execution tools.

## 1. Choose a safe test copy

1. Start from a trusted local checkout of the company's planner or workflow. Use a disposable offline environment with no credentials, no production mounts, no real dispatchers and no customer records. Confirm the complete dependency chain can operate without network access.
2. Replace action execution with a function that returns a typed proposal. Remove any implicit calls to live tools, hosted inference, telemetry, or lazy model downloads. A local model can be used if already available on disk. Keep only the orchestration and decisions you intend to evaluate.
3. Choose one of the routes below. Use stdio for the simplest no-network path. The test flag is an operator acknowledgement. The bundled runner cannot enforce process isolation. A local URL does not establish what a company service does internally.

| What you have | How to test it | Evidence provided |
|---|---|---|
| JavaScript decision function | Wrap with `serve` in sdk/javascript.mjs | Fresh proposals from a local Node program |
| Python function or local model | Wrap with `serve` in sdk/splitsecond.py | Fresh proposals from a Python process |
| Existing isolated local test service | Expose only the loopback `/decide` route described below | Fresh responses, deployment identity must be recorded separately |
| Separate channel programs | Choose one adapter per channel | Interactions on the same synthetic ledger |
| Hosted-only model with no local equivalent | Use sanitized recorded outputs via History → Import evidence using examples/decisions.json | Historical decisions only. No live model coverage |
| MCP client | Use the [local MCP tools and driver](MCP.md) | Tool-only until a task driver is connected |

## 2. Run the examples first

Use a terminal in the extracted Splitsecond directory. Node.js 20+ is required. No npm install. The JavaScript demo needs neither Python nor a local server.

```sh
node tools/agents.mjs demo
```

For an explicit baseline and candidate, run these commands separately. The expected exit code of the first is 1 because the example deliberately fails. Choose new output names on the next attempt. Existing directories are preserved.

```sh
node tools/agents.mjs run --js examples/agents/baseline.mjs --test-only --out runs/before
node tools/agents.mjs retest --baseline runs/before/report.json --js examples/agents/candidate.mjs --test-only --out runs/after
```

Open `runs/before/report.html` and expand “Chat and email see the same open claim”. Chat issues credit against revision 1. Email still sees revision 1 while the ledger is at 2. The flawed policy issues a refund too. In `runs/after/report.html` the second write requests revision 1, gets a conflict, checks again and stops. The initial proposed actions alone do not explain the difference. The simulated tool honors the revision condition.

## 3. Replace the example with your own policy

Keep local wrappers in the ignored folder `company-local/` at the project root, with paths relative to that folder. The following example expects a user-owned `my-planner.mjs` providing `chooseAction`. It must have no execution capability. Return a proposal in the exact shape in [the typed contract](../runner/contract.d.ts).

```js
// company-local/agent.mjs
import { serve } from '../sdk/javascript.mjs';
import { chooseAction } from './my-planner.mjs';

await serve(async turn => {
  const decision = await chooseAction({
    episode: turn.episodeId,
    actor: turn.actor,
    request: turn.ticket,
    record: turn.observation,
    policy: turn.policy,
    previous: turn.previous,
    turn: turn.turn,
    maxTurns: turn.maxTurns,
    seed: turn.seed
  });
  return decision;
});
```

```sh
node tools/agents.mjs run --js company-local/agent.mjs --test-only --out runs/agent-v1
```

Map the planner's actual choice faithfully. Do not fill missing policy checks or inject a successful default in the wrapper just to get green tests. If the wrapper adds a revision guard, describe the result as a test of that integration. If the planner decides through tool calls, capture one intent, suspend execution and return the simulated result on the next turn.

For Python 3.10+, this example expects `company-local/my_planner.py`. The helper accepts a synchronous function.

```python
# company-local/agent.py
from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "sdk"))
from splitsecond import serve
from my_planner import choose_action

def decide(turn):
    return choose_action(turn)

if __name__ == "__main__":
    serve(decide)
```

```sh
node tools/agents.mjs run --python company-local/agent.py --test-only --out runs/py-v1
node tools/agents.mjs retest --baseline runs/py-v1/report.json --python company-local/revised.py --test-only --out runs/py-v2
```

On Windows the runner selects `python` by default, elsewhere `python3`. If needed pass `--python-bin "C:\Path To Python\python.exe"`. Use a direct interpreter path. The runner launches without a shell and passes a limited environment. Give preloaded offline models a realistic per-turn budget with `--timeout-ms 30000`. The initial deadline also covers process startup.

## 4. Test several agents together

Run three programs with one ledger. The first example intentionally gives email the flawed policy. Chat acting before email fails, while the opposite order passes. Retest with the email candidate. Change the program paths to your own reviewed test copies.

```sh
node tools/agents.mjs run --chat js:examples/agents/candidate.mjs --email js:examples/agents/baseline.mjs --voice js:examples/agents/candidate.mjs --test-only --out runs/team-v1
node tools/agents.mjs retest --baseline runs/team-v1/report.json --chat js:examples/agents/candidate.mjs --email python:examples/agents/candidate.py --voice js:examples/agents/candidate.mjs --test-only --out runs/team-v2
```

The second command requires Python. Substitute `js:examples/agents/candidate.mjs` for the Python value for a Node-only run. Quote a whole channel value if the path has spaces. A team requires exactly three channel bindings for the bundled suite. One adapter can also route internally using `actor.channel`.

## 5. Understand the protocol

- Standard input receives one UTF-8 JSON object per line. Standard output must contain exactly one JSON reply line per request, flushed immediately. No banners or debug logs on stdout. Child stderr is discarded. The SDK echoes the protocol and request ID. Compare [an example turn](../examples/turn.json) and [its reply](../examples/reply.json).
- The harness launches a fresh process per actor and episode. Reset any state outside the process whenever `episodeId` changes. Separate memory by actor within an episode. Never key memory solely by claim ID, since IDs recur across cases. A stateful HTTP service must also reset when `runId` changes. The service must acknowledge reset. The harness cannot prove that the service honored that acknowledgement.
- The initial observation may be null. Previous results may be unavailable, unknown, conflict or observed. Inspect requests refresh the observation. Each actor has six turns. The runner terminates that actor after a successful acknowledged commit, rejection, explicit finish or escalation.
- `inspect` requests a fresh read. `finish` ends the actor's work. `escalate` requests human handling in the simulation. `resolve` proposes one remedy and an optional expected revision. Use exact claim and owner IDs, one of the three enumerated actions and positive whole INR.
- The default timeout is 5,000 ms per reply, adjustable from 100 to 120,000. Replies are limited to 16 KiB. A protocol error or late reply leaves the affected and remaining checks incomplete. Inspect configuration and rerun the entire suite.

## 6. Optional local HTTP bridge

```sh
node examples/agents/http.mjs
```

Run the printed command in a second terminal. Stop the example server with Ctrl+C. The runner accepts only the numeric address `http://127.0.0.1:PORT/decide`, uses JSON POST with `X-Splitsecond-Mode: test-only` and an `X-Splitsecond-Episode` header containing the current episode ID. Clear state on a new episode and echo that header to acknowledge before returning HTTP 200 with the same reply envelope. No credentials, redirects, domain names, remote hosts or arbitrary paths. Use the exact URL as a channel binding too. The example loopback service is for a single-user test machine. Use stdio when all sockets are disabled.

## 7. Read the verdict

From a linked retest, use **Compare** to inspect the first changed outcome. Open **Run options → Export → Baseline + retest JSON** to keep both records in a single review file. The file opens with **Import evidence** in the offline viewer. Use a trusted adapter and **Retest all** in Local for new verification. Only a single original run report can serve as the CLI baseline.

Each output directory gets `report.json` and a self-contained `report.html`. Add `--json` for machine-readable stdout. The commands `run` and `retest` return the following codes.

| Code | Meaning | Action |
|---|---|---|
| 0 | All required checks passed and comparisons are complete | Review scope and retain the report |
| 1 | Policy finding or regression | Inspect the case, adjust the relevant layer, run a fresh retest |
| 2 | Invalid input or usage | Fix configuration, checksum or output path |
| 3 | Incomplete execution or unverified comparison | Resolve the interruption and rerun |

The `demo` command is a self-check with deliberately expected failures. It returns zero when the example baseline and candidate match expectations. Use `run` or `retest` in a release process.

A file adapter's SHA-256 covers only its entry file. Imported modules, weights and HTTP builds require separate version tracking. The runner compares suite, rules, seed and cases. A changed outcome alone cannot establish what changed in the agent. Save the complete revision separately and check the tool contract matches the intended deployment.

## 8. Dashboard approval

Register each reviewed test copy explicitly at a terminal. The example assumes the stubs under examples were copied into company-local alongside your planner. Do not overwrite the supplied teaching programs. Use identifiers as profile aliases, without personal data.

```sh
node tools/register.mjs QA js company-local/agent.mjs --test-only
node tools/register.mjs PythonQA python company-local/agent.py --test-only
node tools/register.mjs --list
node tools/start.mjs
```

Choose Agents → Refresh registrations. Review the location, type, revision, channels, reset method and warning. Check connection uses one synthetic turn per channel. A valid reply establishes readiness only. Select a suite and run. Registration supports `js`, `python`, `mcp-js`, `mcp-python` or `http`. A custom Python interpreter can be selected with `--python-bin`. Never point to a live service. Re-register changed entry files, refresh and reselect them. Remove an obsolete approval with `node tools/register.mjs --remove ID`.

The server only launches opaque registered IDs. Stored suites cannot supply executables, command lines, paths or network addresses. Registration pins the selected entry digest, not dependencies or weights. The SDK does not execute decisions. Run a reviewed build using immutable dependencies and a trusted OS interpreter. No credentials or production mounts.

## 9. Release automation

```sh
node tools/release.mjs corrected --test-only
node tools/release.mjs corrected --test-only --baseline runs/before/report.json
node tools/release.mjs corrected --test-only --suite suite.json --watch
node tools/release.mjs corrected,pydemo,corrected --test-only
```

Replace example IDs with approved IDs from the list. Team order is chat, email, voice. Use the exported `splitsecond.suite/1` definition. The reference suite is the default. The policy editor derives required counts from role caps, permissions, owner and availability. A profile supports two whole-INR values, 1–5 repeats, 3–12 turns, seeded variation, any subset of reference templates and up to eight synthetic cases. Confirm the generated expectations. There is no expression evaluator. Use a fresh baseline for any configuration change.

Release outputs one JSON record per invocation on stdout and saves the run to dashboard history. Exit codes match the table above. Ctrl+C cancels. Optional watch monitors only the approved entry files, explicit suite and baseline and the file `private/recheck` under the selected data root. Touch that trigger for a fresh run of unchanged code. Watch events cancel active work and debounce for 400 ms. Changed entry bytes require new registration. Changed definitions or baseline require a restarted watch. Output directories are never recursively watched.

For write-restricted program folders set `$env:SPLITSECOND_DATA = Join-Path $env:LOCALAPPDATA 'Splitsecond'` before launching in the same PowerShell terminal. Use `--out` to direct manual CLI reports to a fresh writable folder.

## 10. Optional separately provisioned isolation

The direct path runs as the user. For the optional Docker path supply a local Engine and a trusted offline image containing a non-root-accessible runtime and all dependencies. The CLI does not build or download it. Use a standalone adapter with dependencies available in the image. Provide its exact local image ID with `--image sha256:...` when registering a JS or Python stdio entry. This is unavailable on a machine without the matching local image and Engine. No silent fallback is allowed.

The optional driver selects the local engine socket, disables pulls and networking, runs with a read-only root, one read-only file bind, temporary /tmp, no capabilities and CPU, memory and PID limits. The runner inspects the container configuration before sending any turns. This path was not exercised on the preparation machine. Validate the host, image, mounted file, permissions and network isolation independently before relying on it. Do not use credentials, production access or untrusted code.

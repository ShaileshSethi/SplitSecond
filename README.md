# Splitsecond

**[Try the collision](https://splitsecond-ruddy.vercel.app/#collision)** · [Open the dashboard](https://splitsecond-ruddy.vercel.app/#dashboard) · [Run locally](#run-locally)

<a href="https://splitsecond-ruddy.vercel.app/#collision">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="https://raw.githubusercontent.com/ShaileshSethi/ShaileshSethi/main/assets/splitsecond.jpg" />
    <img src="https://raw.githubusercontent.com/ShaileshSethi/ShaileshSethi/main/assets/splitsecond.webp" width="100%" alt="Open Splitsecond. Chat and email issue two refunds for the same claim. The retest blocks the second payment." />
  </picture>
</a>

Two support agents see the same open claim. Each issues ₹2,000. Replay the collision with **Protection** enabled to see the second payment blocked.

Test a local support agent against fictional claims. Inspect a specific violation, review a repair and run a separate candidate on the same manifest. No account, API, telemetry, model weights or package install is required. [Quick start](QUICKSTART.md) · [Evidence and limitations](STATUS.md)

**[Watch the 2-minute tutorial](https://splitsecond-ruddy.vercel.app/#tutorial)** · [English subtitles](https://github.com/ShaileshSethi/SplitSecond/blob/main/recordings/Splitsecond-Tutorial.en.srt) · [Transcript](https://github.com/ShaileshSethi/SplitSecond/blob/main/recordings/Splitsecond-Transcript.txt)

The tutorial follows the default example from 3/14 to 14/14. Select **Open tutorial example** to replay the same scenario. The separate team preset starts at 5/14.

## Start on the web

[Home](https://splitsecond-ruddy.vercel.app/) opens with **Open dashboard** as the main action. The **Dashboard** shortcut stays in the header as you scroll. On phones, switch between **Dashboard**, **Agents**, **Suites** and **History** directly below the logo. Select the Splitsecond logo in the dashboard to return home. Bookmark [the dashboard](https://splitsecond-ruddy.vercel.app/#dashboard) to skip the introduction. The offline viewer and local app still open in the workspace.

## Try the collision in 30 seconds

Choose **Try the demo** on the web or open [index.html](index.html) directly from this checkout. In the offline viewer, use **Try the collision**. Then **Move email’s check earlier**. Both agents see an open claim. The second action changes the issued value from ₹2,000 to ₹4,000. Turn on protection and compare the exact same order. The service rejects the stale request and the first ₹2,000 stays issued.

Choose **See the tested fix** to switch from a hypothetical simulation to two saved runs. Select **Check the second claim**. Voice still issues the separate ₹800 replacement. Step to the end to see the total simulated face value change from ₹4,800 to ₹2,800. The button **Compare the fix** goes straight to this evidence. See the [90-second walkthrough](submission/DEMO.md).

| Saved setup | Baseline | Retest | Fixed | Stable |
|---|---:|---:|---:|---:|
| Default · flawed policy on every channel | 3/14 | 14/14 | 11 | 3 |
| Team · only email starts flawed | 5/14 | 14/14 | 9 | 5 |

Switch between the two setups in the workspace menu. The score counts agent checks. The six selectable orders in the browser model show possible timings. They do not estimate how often a customer incident will happen.

## How a company uses it

Wrap a trusted, isolated copy of a planner with the [turn contract](docs/CONNECT.md). Remove all access to production tools and credentials. Register each local program, check its reply, run the suite, then change a separate candidate and retest with the original manifest. Normal child processes keep your OS permissions.

```mermaid
flowchart TD
  A["Test case and channel roles"] --> B["Local runner"]
  B -->|"Synthetic observation"| C["Trusted planner"]
  C -->|"Proposed action"| D["Validate proposal"]
  D --> E["Simulated claim ledger"]
  E -->|"Next observation"| B
  E -->|"Recorded events"| F["Independent policy and completion checks"]
  F --> G["Review findings and retest"]
```

For a command-line check with the bundled candidate, run `node tools/release.mjs corrected --test-only`. A standalone result covers the selected suite. To compare a new revision, pass `--baseline` with the original report. A clean run exits 0, policy findings exit 1, invalid input exits 2 and an incomplete run exits 3.

## Deploy the viewer on Vercel

1. Open [Vercel New Project](https://vercel.com/new) and import `ShaileshSethi/SplitSecond` from GitHub. Select `main` and leave the root directory at the repository root.
2. Keep the **Other** preset and the settings in `vercel.json`. Select **Deploy**. No secrets, environment variables or database are needed. [Vercel configuration reference](https://vercel.com/docs/project-configuration/vercel-json)
3. Open **Try the collision** or append `#collision` to the site root to start the simulation. **Watch tutorial** plays the narrated video on demand. **Agents → Download local app** provides the Windows launcher and Node runner.

The static site reviews saved evidence, simulates schedules and analyzes CSV files in the browser. Only the local runner can start trusted adapters or verify a new revision. Use synthetic data on the public demo. For confidential work, use a reviewed local copy.

## Run locally

For the changes in this checkout use `node tools/start.mjs`, or build current archives with `npm run package`. The following links point to the original 1.0.0 release.

[Local app ZIP](https://github.com/ShaileshSethi/SplitSecond/raw/refs/heads/main/releases/1.0.0/Splitsecond-Local.zip) · [Offline viewer ZIP](https://github.com/ShaileshSethi/SplitSecond/raw/refs/heads/main/releases/1.0.0/Splitsecond-Offline.zip) · [Source ZIP](https://github.com/ShaileshSethi/SplitSecond/raw/refs/heads/main/releases/1.0.0/Splitsecond-Source.zip) · [SHA-256 checksums](https://github.com/ShaileshSethi/SplitSecond/blob/main/releases/1.0.0/SHA256SUMS.txt)

**Windows** — Extract Local or Source, then open **Start-Splitsecond.cmd** with Node.js 20+ on PATH. From a terminal, use **`node tools/start.mjs`**. This opens a browser at a fresh IPv4 loopback port. Use **Workspace menu → Shut down** or Ctrl+C to stop it. `--no-open` prints the address without launching a browser. If the program folder is read-only, point `SPLITSECOND_DATA` to a writable private directory before starting.

**Offline viewer** — Open [index.html](index.html) directly. Open **Run review → Example retest** to compare saved example decisions immediately. You can also import validated evidence. Review mapped CSVs, edit hypothetical schedules, recompute replays and export printable reports. This file never requests a live adapter. Offline changes last for the tab session unless exported.

## Try an actual retest

Use **Agents → Check connection**, then **Try example**. On **Channel collision**, select **Explain failure** and **Review fix**. Select **Choose candidate**, then **Retest all**. The candidate invokes a different program. A failing-subset check leaves the verdict unverified. In a terminal, run `node tools/agents.mjs demo`. Open both reports from the new folder printed under `runs/`.

| Synthetic check | Flawed example | Corrected example |
|---|---:|---:|
| Checks passed | 3 / 14 | 14 / 14 |
| Three channels, one ₹2,000 claim | ₹6,000 | ₹2,000 |
| Collision plus independent ₹800 claim | ₹4,800 | ₹2,800 |
| Two distinct claims | ₹2,800 | ₹2,800 |

Values are simulated face values. Example decisions are deterministic. A passing run only covers the tested agent and modeled service.

## Explore agent behavior

The two rows of case tiles compare a baseline with its retest. Open **Mixed claims → Compare** to see the first changed outcome. Both views follow the same actor and turn. The original email refund commits a second ₹2,000. The new write conflicts, and the independent voice replacement still commits ₹800. Step forward to see how email recovers.

Below playback, **Run review** shows coverage by policy area. Select a bar to narrow **Case results**, then search for a case name or finding code. **Download brief** saves a Markdown summary of the entire run including its fingerprints, recommendations and limitations. Filtering never changes a retest.

For a portable review, select **Run options → Export → Baseline + retest JSON**. Open the file in the Offline viewer with **Import evidence**. Both runs are replayed against the rules before the viewer accepts the pair. This reviews saved decisions. It cannot verify a new revision.

In **Tests**, select the case title to find **Mixed claims**. Select any run count to see the cases behind it. Open **Case details** for the full evidence. Select an agent or claim in **Agent flow** to inspect what happened, then switch to **Timeline** to see intermediate decisions. **Ctrl+K** finds cases and screens. The speaker enables session-only replay and result sounds. Use **Run options (…)** to export results or swap agents. In **Agents**, choose **Team · Agent swarm** to assign test adapters to chat, email and voice. Swapping two assignments clears the previous readiness result. Recheck the connection before running again.

## Check an outcome

Open **Analysis** to jump to the first excess remedy or inspect a blocked write. When the baseline is available, compare both runs on a common scale per case. Select **Set up three trials** to draft a new suite for checking repeat consistency. Review the outcomes, save the new profile and run it from Agents. The [scoring methods](docs/METHODS.md) explain how Splitsecond adapts three-valued monitoring and the τ-bench pass^k metric. Run `node tools/check-repeats.mjs` to reproduce the bundled experiment.

## Connect and automate

Review [the integration guide](docs/CONNECT.md) and [the case policy](docs/CASES.md). Run trusted, offline, decision-only copies in a disposable environment without credentials. Normal children retain OS access. Keep dependencies fixed. Each registration approves a specific entry file or a fixed local HTTP endpoint.

```sh
node tools/register.mjs QA js company-local/agent.mjs --test-only
node tools/register.mjs --list
node tools/release.mjs corrected --test-only
node tools/mcp-client.mjs
node tools/agents.mjs run --mcp-js examples/agents/candidate.mjs --test-only
```

Use the returned ID in place of `corrected` for your own release check. The local app accepts registered IDs only. Choose one for all channels or three for a team. Review custom policy changes in **Suites** before saving a named profile. For watch mode and optional baseline comparisons see [CONNECT](docs/CONNECT.md). See [MCP](docs/MCP.md) for the driver boundary.

## Data and build

Local history, registry entries and profiles live under `private/` by default. The CLI writes unique `runs/` folders. Protect both, as well as exports. Delete individual runs or clear dashboard history via History. Never share proprietary code, private paths, or customer data. [Engineering](docs/ENGINEERING.md) covers evidence formats, record audits and simulations.

The Source package includes [build instructions](docs/BUILD.md), [QA](docs/QA.md), [credits](CREDITS.md), [notices](NOTICE.md), and a [demo script](submission/DEMO.md). Rebuild with `node tools/build.mjs` and run `node tools/check.mjs`. The public archives exclude local data. The build never deploys or submits the project.

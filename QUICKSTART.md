# Splitsecond · Quick start

Extract the archive before opening any files. Nothing requires an account, a key or npm install.

## First visit

1. Open **index.html** in your browser. Choose **Try the collision** to start a private simulation with a ₹2,000 claim.
2. Select **Move email’s check earlier**. The two checks now happen before either action. Turn protection on, then off, to compare the same order. Try ₹1,500 and select **Apply**. **Reset** restores the default. **Exit** returns to the original evidence.
3. Choose **See the tested fix**. This switches to saved Mixed claims evidence at the changed email decision. **Check the second claim** shows the required ₹800 voice action on both sides. The retest finishes after two further decisions. Download the brief or the paired JSON at the end.
4. **Workspace menu → Flawed email only** opens the separate team example with 5 of 14 checks passed. **All channels flawed** restores the default with 3 of 14. Neither saved run calls your adapter.

## Local or Source

1. With Node.js 20+ on PATH, double-click **Start-Splitsecond.cmd**. The equivalent terminal command is `node tools/start.mjs`. Open the printed 127.0.0.1 address if the browser does not open. Use **Workspace menu → Shut down** to stop the runner.
2. Select **Try example**. This launches the flawed decision function. Expect 3 passed, 11 failed. On **Channel collision**, select **Explain failure**. Email read revision 1, but the claim was already at revision 2 when its refund committed.
3. Select **Review fix** to inspect the sample change. Select **Choose candidate**, then the corrected example. **Retest failing** only gives feedback. **Choose candidate → Retest all** invokes a separate implementation across the full manifest. Expect 14 passed. Select the case title and choose **Mixed claims** to see the independent ₹800 remedy.
4. Select **Compare** in Mixed claims. At the first changed outcome, the same refund request commits on the left and is blocked on the right. Step forward to check the independent claim. Select **Close**, then scroll down to **Run review**. Choose a policy area to filter cases or **Download brief** to save the full review.
5. Use **Workspace menu → History** to compare records or delete them. In Tests, **Run options (…) → Export** saves JSON or a printable HTML report. Evidence covers synthetic checks only. The service models atomic revision checks in memory.

## Test a company policy

Use a reviewed offline copy of decision code. Remove production tools, network dependencies and credentials. Open **Agents → Connect a test copy** for JavaScript and Python stubs, a sample request and the response format. From the project root, after reviewing the wrapper, run the following command.

```sh
node tools/register.mjs QA js company-local/agent.mjs --test-only
```

Select **Refresh registrations**, choose the program for each channel, then **Check connection**. A valid reply confirms connectivity only. Use **Run tests** for policy and completion checks. Review a finding, update a separate copy, register it under a new name and select **Choose candidate → Retest all**. The command `node tools/release.mjs corrected --test-only` runs the bundled corrected sample.

## Explore a run

- Click a run count to filter the cases or the case title to search all cases. **Details** or **Case details** opens the evidence.
- **Agent flow** links chat, email and voice to the claims they acted on. Click an agent for limits and events, or a claim for the expected and final counts. Click a label on a connection to jump to that moment. **Timeline** shows every step.
- Press **Ctrl+K** to find a case or screen. Use the arrow keys, Enter and Escape. The speaker enables optional chimes until you mute them or reload.
- In Local, choose **Agents → Team · Agent swarm** under Adapter routing. Choose an approved adapter per channel. Use **Swap** to exchange two assignments, then **Check connection**. You can also open **Run options (…) → Swap agents** from Tests. Assignment changes apply to future runs. They leave saved evidence intact.

## Understand the result

Open **Analysis** next to the run button. On small screens, use the orange bar chart. Select a case marker or jump to the decision that exceeded the allowed count. The claim icons show the count status at the current replay step. A matching count stays pending until the case ends. The case badge shows the final outcome, including attempted policy violations.

In Local, **Set up three trials** drafts a new suite. Review and save it, then run the selected agent from Agents. Analysis shows how many cases passed every trial. See [Scoring methods](docs/METHODS.md) for the algorithm and its limits.

## Offline viewer

Double-click **index.html**. The opening trace is saved example evidence. For a quick walkthrough, pick **Mixed claims**, scroll to **Run review** and select **Example retest**. Select **Compare** to put the two ledgers side by side. Close the comparison and use **Example baseline** to return to the failure. Use **Import evidence** with `examples/example.json` or `examples/decisions.json`. The latter is historical input only. Open the **Workspace menu** to reach Records and Simulator. Use **Records → Try sample** and review the mapping before confirming the one-remedy policy. **Simulator** loads files under `fixtures/valid`, enumerates all schedules and can export a separate replay. Edits in file mode last until reload unless you download them.

To keep both runs together, use **Run options → Export → Baseline + retest JSON** and load the downloaded file with **Import evidence**. With separate files, import the original baseline JSON first and its retest JSON second. A retest alone shows current results. The viewer checks both records before it displays earlier values or fixes. **Compare selected** in History is a manual comparison and cannot verify a change.

The viewer cannot launch adapters. Get the Local package for fresh tests. In Local, review docs/CONNECT.md before registering a trusted offline planner. Remove credentials, external inference, dispatchers and production access. A normal adapter runs with the operator's OS permissions. No production agents were tested.

Keep both SIL font license files under assets/fonts with any copy. The bundled examples are fictional.

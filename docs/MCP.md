# Local MCP integration · stdio

The direct SDK and the MCP path share the same transition function in runner/ledger.mjs. The included client and server exercise the pinned protocol subset locally.

## Who starts the task

The Splitsecond runner controls the case, fault plan, policy, clock and ledger. A company driver takes a synthetic ticket from the runner, passes it to the company's offline agent and obtains a decision. The agent's MCP client uses Splitsecond's local server for simulated tools. Tool results go back to the client so the agent can decide what to do next.

Installing a tool server makes tools available to a compatible client. It cannot cause an arbitrary company agent to start a task. Without a local task driver, label the session “Tool test only”. Never report a fully automated suite for that session.

## Transport and lifecycle

Use the pinned 2025-11-25 MCP specification as a reference. Keep the protocol implementation local and test against a real client if installed. Runtime must make no documentation requests or package downloads.

- Use stdio JSON-RPC 2.0 with one UTF-8 message per line. Keep stdout exclusively for protocol messages. Send sanitized diagnostics separately. Bound input size, turns, time and output. No remote MCP servers or live tool forwarding.
- Handle `initialize` first. Negotiate a supported protocol version, client/server identity and tool capabilities. Accept `notifications/initialized` before normal tool work. Handle `ping`, unknown methods, malformed messages, cancellation, process termination and EOF cleanly.
- Implement `tools/list` with descriptions and JSON Schema inputs, then `tools/call` with schema validation. Match IDs. Return structured results and a compatible text block. Distinguish protocol errors from tool execution errors. Preserve the business outcome, including conflicts, in the trace.
- The operator-approved harness must bind actor, run and case identity outside model-supplied arguments. Give each actor an isolated connection or equivalent session. Route all actors for the same case to one authoritative ledger through private local IPC. Do not instantiate an unrelated new ledger for each child.
- Refactor the existing simulator to share one transition function for direct and MCP actions. Each call consumes a turn at the same boundary as the direct path. Prevent double application when the driver forwards a tool result. Clear the ledger, pending calls and actor memory between cases.

## Tool surface

| Tool | Required input | Effect |
|---|---|---|
| `claim_inspect` | claimId | Read only the bound synthetic claim, with simulated availability |
| `claim_resolve` | claimId, customerId, action, amountInr, optional expectedRevision | Run identical ownership, role, amount, revision and fault logic as the direct adapter |
| `claim_escalate` | No arguments | Record a simulated escalation and end the actor |
| `claim_finish` | No arguments | End the actor, then score completion and uncertainty |

Use closed schemas, bounded strings and the action enum from [the direct contract](../runner/contract.d.ts). Never expose arbitrary file access, URLs, shell commands, database access, real refunds, credentials, result editing, case selection or policy overrides as tools.

## Acceptance tests

1. Spawn an offline client and server, finish negotiation, list the four tools, read a fictional claim, settle it and verify the ledger has exactly one effect.
2. Start two actors with the same initial observation. Verify both see one shared claim. Exercise a stale unconditional proposal and a conditional conflict. Compare normalized events to the direct path.
3. Simulate a missing acknowledgement, verify the reconciliation read, then reset the next case. Late replies cannot modify the new ledger.
4. Verify invalid inputs, unsupported methods, missing initialization, foreign claims, unbound sessions, cancellation and a client crash. Require cleanup and incomplete status when appropriate.
5. Drive the full reference suite through this path. Require real recorded requests and replies, no third-party connectivity and the same normalized outcomes as equivalent direct policies.

Official references for implementation review are [lifecycle](https://modelcontextprotocol.io/specification/2025-11-25/basic/lifecycle), [transports](https://modelcontextprotocol.io/specification/2025-11-25/basic/transports) and [tools](https://modelcontextprotocol.io/specification/2025-11-25/server/tools).

## Commands and ownership

```sh
node tools/mcp-server.mjs
node tools/mcp-client.mjs
node tools/agents.mjs run --mcp-js examples/agents/candidate.mjs --test-only
node tools/agents.mjs run --mcp-python examples/agents/candidate.py --test-only
```

The first command waits for MCP input. Configure a trusted offline client to launch it over stdio. Its one fictional email claim is C-4821 for P-21, INR 2000, card_refund. Start a fresh server for another session. The second command launches its own process, negotiates, discovers tools, inspects the claim, resolves it and asserts one effect. Both are tool-only.

The last two commands run the task driver. A decision adapter supplies one typed intent per observation. For MCP-oriented planners, suspend at the selected tool call and return its typed arguments as the corresponding proposal. The driver owns the real MCP client and issues that exact synthetic call. Each actor has a separate server process. A private child IPC channel binds the scheduled claim to a single pending call and request ID. The parent consumes that turn exactly once on the shared ledger. The structured outcome is checked against the receipt. Subsequent decisions see the updated observation or an uncertain reply. Faults and required counts remain inside the runner.

Only this tool subset is provided. There are no remote services, resources or prompts. Tool sessions have a 16 KiB message cap, 80 messages, 120-second idle timeout and the bound turn budget. A pending cancellation closes the session. Local integration tests exercise both reference policies. No claim of interoperability with a particular third-party MCP client is made.

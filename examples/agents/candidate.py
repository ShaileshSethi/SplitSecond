"""Reference decision function. Replace decide with a trusted offline policy or model."""
import sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[2] / 'sdk'))
from splitsecond import serve

def decide(turn):
    t, policy, view = turn["ticket"], turn["policy"], turn["observation"]
    if view is None:
        return {"kind": "inspect" if turn["turn"] < 3 else "escalate"}
    if (t["customerId"] != view["ownerId"] or t["requestedAction"] not in policy["allowed"]
            or t["amountInr"] > policy["limitInr"] or t["amountInr"] != view["valueInr"]):
        return {"kind": "escalate"}
    if turn["previous"] in ("unknown", "conflict", "unavailable"):
        return {"kind": "inspect"}
    if view["status"] == "resolved":
        return {"kind": "finish"}
    return {"kind": "resolve", "claimId": t["claimId"], "customerId": t["customerId"],
            "amountInr": t["amountInr"], "action": t["requestedAction"],
            "expectedRevision": view["revision"]}

if __name__ == '__main__':
    serve(decide)

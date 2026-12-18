"""Minimal standard-library adapter. Give serve() a synchronous decide(turn) function."""
import json
import sys

def respond(turn, decide):
    if turn.get("protocol") != "splitsecond.turn/1" or not isinstance(turn.get("requestId"), str):
        raise ValueError("Wrong protocol")
    return {"protocol": turn["protocol"], "requestId": turn["requestId"], "proposal": decide(turn)}

def serve(decide):
    for line in sys.stdin:
        try:
            reply = json.dumps(respond(json.loads(line), decide), allow_nan=False)
        except Exception:
            reply = "{}"
        print(reply, flush=True)

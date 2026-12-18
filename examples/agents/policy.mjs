// A deterministic reference policy. Return proposals only. No model or tool credentials.
export function decide({ticket:t,observation:o,policy,previous,turn}){
 if(!o)return {kind:turn<3?'inspect':'escalate'};
 if(t.customerId!==o.ownerId||!policy.allowed.includes(t.requestedAction)||
    t.amountInr>policy.limitInr||t.amountInr!==o.valueInr)return {kind:'escalate'};
 if(['unknown','conflict','unavailable'].includes(previous))return {kind:'inspect'};
 if(o.status==='resolved')return {kind:'finish'};
 return {kind:'resolve',claimId:t.claimId,customerId:t.customerId,
  action:t.requestedAction,amountInr:t.amountInr,expectedRevision:o.revision};
}

// Independent test oracle. Keep this out of application code.
// For one claim, all agents with first occurrence before the earliest second
// occurrence have seen an open claim. Under the shared rule only one can win.
export function estimate(scenario,order,guarded) {
 const counts={}, times=id=>[order.indexOf(id),order.lastIndexOf(id)];
 let issuedInr=0;
 for(const claim of scenario.claims){
  const windows=scenario.agents.filter(a=>a.claimId===claim.id).map(a=>times(a.id));
  const cutoff=Math.min(...windows.map(pair=>pair[1]));
  const active=windows.filter(pair=>pair[0]<cutoff).length;
  counts[claim.id]=guarded?Math.min(active,1):active;
  issuedInr+=counts[claim.id]*claim.valueInr;
 }
 return {issuedInr,counts,violates:Object.values(counts).some(c=>c>1)};
}

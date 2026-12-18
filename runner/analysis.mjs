import {expand} from './suites.mjs';
// Derived only from manifest data and recorded decisions. See docs/METHODS.md.
// A three-valued finite episode monitor, adapted from Bauer, Leucker & Schallhart.
// "complete" means the END of the episode was observed, including a policy timeout
// (turn exhaustion). A broken transport or a replay prefix does not emit END.
export function monitorClaims(spec,events,complete=false){
 const rows=new Map(spec.claims.map(c=>[c.id,{
  id:c.id,required:spec.expected[c.id],count:0,amount:0,first:null,breach:null
 }]));
 for(const e of events){
  if(!['committed','committed-reply-lost'].includes(e.result))continue;
  const x=rows.get(e.claimId);
  if(!x||!(e.issuedInr>0))throw Error('Commit outside the claim ledger.');
  x.first??=e.step;
  x.count++;x.amount+=e.issuedInr;
  if(x.count>x.required)x.breach??=e.step;
 }
 return Array.from(rows.values(),x=>({...x,
  state:x.breach?'excess':!complete?'pending':x.count<x.required?'missing':'met'
 }));
}

// Yao et al., τ-bench section 3. Count all-success k-subsets, never best-of-k.
// Computed on validated runs. Withhold the whole curve if coverage is uneven.
function choose(n,k){
 if(k>n)return 0;
 let r=1;
 for(let i=1;i<=k;i++)r=r*(n-i+1)/i;
 return r;
}
export function consistency(run){
 const n=run.definition.repeats,rows=new Map(),blocked=reason=>({reason,curve:[]});
 if(run.format!=='splitsecond.run/3')return blocked('Historical decisions cannot measure repeat consistency.');
 if(run.partial)return blocked('A subset cannot measure consistency across the suite.');
 if(!Number.isInteger(n)||n<1||n>5||!run.manifest.length||run.cases.length!==run.manifest.length)
  return blocked('Missing trials.');
 if(JSON.stringify(expand(run.definition))!==JSON.stringify(run.manifest))
  return blocked('The manifest does not match the reviewed suite.');
 for(const [i,{id,...task}] of run.manifest.entries()){
  const item=run.cases[i];
  if(id!==item?.id||!['pass','fail'].includes(item.status))return blocked('Complete every trial before scoring consistency.');
  const [key,suffix,...rest]=id.split('~');
  const trial=n===1?1:Number(suffix);
  if(!key||rest.length||(n===1?suffix!==undefined:!Number.isInteger(trial)||trial<1||trial>n||String(trial)!==suffix))
   return blocked('Invalid trial identifier.');
  const signature=JSON.stringify(task);
  if(!rows.has(key))rows.set(key,{signature,trials:new Set(),passes:0});
  const row=rows.get(key);
  if(row.signature!==signature||row.trials.has(trial))return blocked('Repeated cases must have distinct trials and identical inputs.');
  row.trials.add(trial);
  row.passes+=Number(item.status==='pass');
 }
 const all=[...rows.values()];
 if(all.some(row=>row.trials.size!==n))return blocked('Missing trials.');
 const curve=Array.from({length:n},(_,i)=>{
  const k=i+1,good=all.reduce((sum,r)=>sum+choose(r.passes,k),0),total=all.length*choose(n,k);
  return {k,good,total,value:good/total};
 });
 return {n,tasks:all.length,curve,mixed:all.filter(r=>r.passes&&r.passes<n).length};
}
export const percentage=x=>Number((100*x).toFixed(1))+'%';

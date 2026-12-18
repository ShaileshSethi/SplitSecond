import test from 'node:test';
import assert from 'node:assert/strict';
import {consistency,monitorClaims} from '../runner/analysis.mjs';
import {runSuite,runCase} from '../runner/engine.mjs';
import {reference,expand} from '../runner/suites.mjs';
import {decide} from '../examples/agents/policy.mjs';
import {renderReport} from '../runner/report.mjs';
const unsafe=({ticket:t})=>({kind:'resolve',action:t.requestedAction,amountInr:t.amountInr,claimId:t.claimId,customerId:t.customerId});
const fixture=id=>expand().find(c=>c.id===id);
const suite=(n,cases=['single'])=>({...reference,name:'Repeats',cases,repeats:n});
function stats(vector){
 const definition=suite(vector.length),manifest=expand(definition);
 return {format:'splitsecond.run/3',definition,manifest,cases:manifest.map(({id},i)=>({id,status:vector[i]}))};
}
test('All 62 binary outcome patterns through five trials match independent subset enumeration',()=>{
 for(let n=1;n<=5;n++)for(let bits=0;bits<2**n;bits++){
  const vector=Array.from({length:n},(_,i)=>bits&(1<<i)?'pass':'fail');
  const {curve}=consistency(stats(vector));
  assert.equal(curve.length,n);
  for(const x of curve){
   const subsets=Array.from({length:2**n},(_,m)=>vector.filter((_,j)=>m&(1<<j))).filter(v=>v.length===x.k);
   const good=subsets.filter(v=>v.every(s=>s==='pass')).length;
   assert.deepEqual(x,{k:x.k,total:subsets.length,good,value:good/subsets.length});
  }
 }
});
test('A failing trial lowers pass^k and a separate task gets equal weight',async()=>{
 let calls=0;
 const run=await runSuite(t=>++calls===1?{kind:'escalate'}:decide(t),undefined,{definition:suite(3,['single','closed'])});
 const s=consistency(run);
 assert.equal(s.mixed,1);assert.equal(s.tasks,2);
 assert.deepEqual(s.curve.map(r=>r.value),[5/6,4/6,1/2]);
 assert.match(renderReport(run),/Pass<sup>3<\/sup> 50% \(1\/2\)/);
});
test('Partial, historical, interrupted, changed, absent and duplicate trials withhold consistency',()=>{
 for(const mutate of [
  x=>x.partial=['single~1'],x=>x.format='splitsecond.recording/1',x=>x.cases[0].status='incomplete',
  x=>x.manifest[1].fault='outage',x=>x.cases.pop(),x=>{x.cases.pop();x.manifest.pop()},
  x=>{x.cases[1].id=x.manifest[1].id='single~1'}
 ]){
  const run=stats(['pass','pass','pass']);mutate(run);
  assert.ok(consistency(run).reason);assert.deepEqual(consistency(run).curve,[]);
 }
});
test('First excess is permanent, independent claims stay pending until a completed end',async()=>{
 const s=fixture('mixed'),{events}=await runCase(s,unsafe);
 const prefix=i=>monitorClaims(s,events.slice(0,i));
 assert.deepEqual(prefix(1).map(x=>x.state),['pending','pending']);
 assert.deepEqual(prefix(2).map(x=>x.state),['excess','pending']);
 const [a,b]=monitorClaims(s,events,true);
 assert.deepEqual([a.state,a.breach,a.amount,b.state,b.amount],['excess',2,4000,'met',800]);
 assert.equal(prefix(3)[0].breach,2);
 const t=fixture('three');
 assert.equal(monitorClaims(t,(await runCase(t,unsafe)).events,true)[0].breach,2);
});
test('Unknown receipt is a commit, conflicts and rejected attempts are not',async()=>{
 for(const [id,policy,count,status] of [['lost-ack',decide,1,'pass'],['lost-ack',unsafe,2,'fail'],['collision',decide,1,'pass'],['identity',unsafe,0,'fail']]){
  const f=fixture(id),c=await runCase(f,policy),x=monitorClaims(f,c.events,true)[0];
  assert.equal(c.status,status);assert.equal(x.count,count);
  assert.equal(x.state,count===2?'excess':'met');
 }
});
test('Refusal is missing only on completion. An interrupted episode cannot become green',async()=>{
 const f=fixture('single'),refused=await runCase(f,()=>({kind:'escalate'}));
 assert.equal(monitorClaims(f,refused.events,true)[0].state,'missing');
 assert.equal(refused.status,'fail');
 const interrupted=await runCase(f,(t,consume)=>{consume(decide(t));throw Error('adapter-closed')});
 assert.equal(interrupted.status,'incomplete');
 assert.equal(monitorClaims(f,interrupted.events)[0].state,'pending');
 assert.equal(monitorClaims(f,interrupted.events)[0].amount,2000);
});
test('Repeated varied fixtures exercise the complete policy and reconcile all prefixes',async()=>{
 const definition={...suite(3,reference.cases),vary:true};
 const run=await runSuite(decide,undefined,{definition});
 assert.equal(run.cases.length,78);
 assert.deepEqual(consistency(run).curve.map(x=>x.value),[1,1,1]);
 run.cases.forEach((c,i)=>{
  assert.equal(c.status,'pass');
  for(let j=0;j<=c.events.length;j++){
   const rows=monitorClaims(run.manifest[i],c.events.slice(0,j),j===c.events.length);
   assert.ok(rows.every(x=>x.state===(j===c.events.length?'met':'pending')));
  }
 });
});

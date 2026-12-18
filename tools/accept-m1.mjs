// Run after implementing Milestone 1. This harness never reads from a network.
import {existsSync,readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
import {root,text} from './build.mjs';
import {estimate} from '../tests/oracle.mjs';
const modulePath=resolve(root, process.argv[2] || 'src/workflow.mjs');
if(!existsSync(modulePath)){
 console.error('Milestone 1 is pending. Implement src/workflow.mjs as described in docs/ENGINEERING.md, then rerun this check. For the starter baseline run node tools/check.mjs.');
 process.exit(2);
}
const {parseScenario,analyzeScenario}=await import(pathToFileURL(modulePath));
assert.equal(typeof parseScenario,'function');
assert.equal(typeof analyzeScenario,'function');
const read=name=>text('fixtures/'+name);
const expected=JSON.parse(text('tests/expected.json'));
const negatives=readdirSync(resolve(root,'fixtures/invalid')).filter(x=>x.endsWith('.json'));
function reject(raw,name){
 assert.throws(()=>parseScenario(raw),err=>err instanceof Error && err.message.trim().length>0,'Expected a readable rejection for '+name);
}
for(const file of negatives) reject(read('invalid/'+file),file);
for(const bad of ['{','null','[]','"empty"','']) reject(bad,'invalid structure');
let checked=0;
function verify(raw,expectedResult) {
 const scenario=parseScenario(raw), original=JSON.parse(raw);
 assert.deepEqual(scenario,original,'Preserve the scenario and its IDs');
 const runs=analyzeScenario(scenario);
 assert.ok(Array.isArray(runs));
 assert.equal(runs.length,expectedResult.orders);
 const seen=new Set();
 let fails=0,peak=0;
 for(const {order,before,after} of runs){
  assert.ok(Array.isArray(order));assert.equal(order.length,2*scenario.agents.length);
  for(const agent of scenario.agents)assert.equal(order.filter(id=>id===agent.id).length,2);
  const key=JSON.stringify(order);assert.ok(!seen.has(key),'Repeated schedule '+key);seen.add(key);
  for(const [guarded,out] of [[false,before],[true,after]]){
   const want=estimate(original,order,guarded);
   assert.equal(out.issuedInr,want.issuedInr,key);
   assert.equal(out.violates,want.violates,key);
   assert.deepEqual({...out.counts},want.counts,key);
   checked++;
  }
  if(before.violates)fails++;
  peak=Math.max(peak,before.issuedInr);
  assert.equal(after.issuedInr,expectedResult.guardedInr);
 }
 assert.equal(fails,expectedResult.failed);
 assert.equal(peak,expectedResult.peakInr);
 assert.deepEqual(scenario,original,'Analysis mutated its input');
 assert.deepEqual(analyzeScenario(scenario),runs,'Analysis must be repeatable');
 console.log('PASS',scenario.id,'|',runs.length,'schedules |',fails,'fail before guard');
}
for(const [id,want] of Object.entries(expected))verify(read('valid/'+id+'.json'),want);
// A fresh case defeats hard-coded display amounts and IDs.
const fresh=JSON.parse(read('valid/three-mixed.json'));
fresh.id='fresh-case';fresh.claims[0].valueInr=73;fresh.claims[1].valueInr=900;
fresh.agents.reverse();fresh.agents[0].id='voice-42';fresh.title='New amounts and channel order';
verify(JSON.stringify(fresh),{orders:90,failed:60,peakInr:1046,guardedInr:973});
console.log('PASS',checked,'policy outcomes,',negatives.length,'invalid fixtures and 5 malformed or non-object inputs.');

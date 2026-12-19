import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import vm from 'node:vm';
import {root,text} from '../tools/build.mjs';
import {estimate} from './oracle.mjs';

const allOrders=vm.runInNewContext(text('src/model.js')+'\n;allOrders',{});
const expected=JSON.parse(text('tests/expected.json'));
for(const [id,want] of Object.entries(expected))test('Independent fixture expectations · '+id,()=>{
 const scenario=JSON.parse(text('fixtures/valid/'+id+'.json'));
 assert.equal(scenario.id,id);
 let failed=0,peakInr=0;
 const orders=allOrders(scenario.agents.length);
 assert.equal(orders.length,want.orders);
 for(const seq of orders){
  const order=seq.map(i=>scenario.agents[i].id);
  const before=estimate(scenario,order,false), after=estimate(scenario,order,true);
  failed+=Number(before.violates);
  peakInr=Math.max(peakInr,before.issuedInr);
  assert.equal(after.issuedInr,want.guardedInr);
  assert.ok(Object.values(after.counts).every(c=>c===1));
 }
 assert.equal(failed,want.failed);assert.equal(peakInr,want.peakInr);
});
test('Negative examples are syntactically valid JSON for the future importer',()=>{
 const paths=readdirSync(resolve(root,'fixtures/invalid')).filter(f=>f.endsWith('.json'));
 assert.ok(paths.length>=14);
 for(const p of paths)assert.doesNotThrow(()=>JSON.parse(text('fixtures/invalid/'+p)));
});

test('Order changes, guard reversal and a different claim amount leave the fixture untouched',async()=>{
 const {parseScenario,simulate,analyzeScenario}=await import('../src/workflow.mjs');
 const raw=text('fixtures/valid/two-same.json'),s=parseScenario(raw);
 const [a,b]=['chat','email'].map(channel=>s.agents.find(x=>x.channel===channel).id);
 for(const amount of [2000,1500,1,1000000000]){
  s.claims[0].valueInr=amount;
  const serial=simulate(s,[a,a,b,b],false);
  assert.equal(serial.issuedInr,amount);
  assert.equal(serial.events.at(-1).result,'skipped');
  for(const order of [[a,b,a,b],[b,a,b,a]]){
   const before=simulate(s,order,false),after=simulate(s,order,true);
   assert.deepEqual(before.events.map(e=>e.result),['open','open','issued','issued']);
   assert.equal(before.issuedInr,amount*2);
   assert.equal(after.events.at(-1).result,'blocked');
   assert.equal(after.issuedInr,amount);
   assert.deepEqual(simulate(s,order,false),before);
  }
  const runs=analyzeScenario(s);
  assert.deepEqual([runs.length,...['before','after'].map(k=>runs.filter(r=>r[k].violates).length)],[6,4,0]);
 }
 for(const bad of [0,-1,1.2,1000000001]){s.claims[0].valueInr=bad;assert.throws(()=>parseScenario(JSON.stringify(s)))}
 assert.equal(parseScenario(raw).claims[0].valueInr,2000);
});

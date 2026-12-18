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

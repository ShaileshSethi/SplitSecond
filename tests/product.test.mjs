import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {reference,expand,review} from '../runner/suites.mjs';
import {execute,runCode} from '../runner/cli.mjs';
import {validateEvidence} from '../runner/evidence.mjs';
import {hash,compare} from '../runner/engine.mjs';
import {parseCsv,audit} from '../src/records.mjs';
import {parseScenario,analyzeScenario,train,verifyReplay,saveReplay} from '../src/workflow.mjs';

const js=name=>({kind:'js',target:'examples/agents/'+name+'.mjs'});
const read=f=>readFileSync(f,'utf8');
test('Immutable manifest, generated boundaries, repeated cases and review',()=>{
 const def={...structuredClone(reference),name:'QA',vary:true,repeats:2};
 const m=expand(def);
 assert.deepEqual(m,expand(def));assert.ok(m.length>28);
 assert.ok(m.some(c=>c.actors[0].ticket.amountInr>c.actors[0].policy.limitInr));
 assert.equal(new Set(m.map(c=>c.id)).size,m.length);
 assert.throws(()=>expand({...def,code:'do something'}));
 assert.throws(()=>expand({...def,reviewed:false}));
 assert.ok(review({...def,reviewed:false}).length);
});
test('Subset, fresh run and checksum with independent ledger reconstruction',async()=>{
 const a=await execute(js('baseline'));
 const b=await execute({...js('candidate'),partial:true},a);
 assert.equal(b.cases.length,11);assert.equal(runCode(b),3);
 assert.ok(b.comparison.changes.every(x=>x.change==='unverified'));
 await validateEvidence(b);
 const c=await execute(js('candidate'),a);
 await validateEvidence(JSON.parse(JSON.stringify(c)));
 assert.equal(compare(a,{...c,adapter:a.adapter}).changes[1].change,'unverified');
 const {digest,...tampered}=structuredClone(c);
 tampered.cases[1].events[0].issuedInr=4000;
 await assert.rejects(validateEvidence({...tampered,digest:hash(tampered)}));
 assert.throws(()=>compare(a,{...c,maxTurns:8}));
});
test('Interrupted actor leaves remaining checks incomplete',async()=>{
 const controller=new AbortController();
 const r=await execute({...js('candidate'),signal:controller.signal,progress:p=>{if(p.done===2)controller.abort()}});
 assert.equal(r.summary.pass,2);assert.equal(r.summary.incomplete,12);
 assert.equal(runCode(r),3);await validateEvidence(r);
});
test('Auditable records, conflicting IDs, uncertain currencies, multiline and quotes',()=>{
 const s=read('examples/csv/records.csv'),r=audit(parseCsv(s));
 assert.deepEqual([r.total,r.excess,r.confirmed.length,r.duplicates.length],[4800,2000,3,1]);
 assert.equal(audit(parseCsv(read('examples/csv/review.csv'))).confirmed.length,0);
 assert.deepEqual(parseCsv('\ufeffa,b\r\n"x,\r\ny","""b"""')[1],['x,\r\ny','"b"']);
 assert.throws(()=>parseCsv('a,b\n"bad'));
 for(const x of ['USD','2026-02-30','bad'])assert.ok(audit(parseCsv(s.replace(x==='USD'?'INR':'2026-12-17',x))).errors.length);
});
test('Q learner gives a legal schedule, replay expectations recompute',()=>{
 const s=parseScenario(read('fixtures/valid/three-mixed.json')),a=analyzeScenario(s);
 const seq=train(s);assert.deepEqual(seq,train(s));
 const x=saveReplay(s,seq);assert.ok(a.some(r=>r.order.join()===seq.join()));
 assert.deepEqual(verifyReplay(x),x);
 x.after.issuedInr=0;assert.throws(()=>verifyReplay(x));
});

import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {reviewRun,reviewBrief,alignedDecisions,evidencePair,validatePair} from '../runner/review.mjs';
import {runSuite,compare,hash,addAdvice} from '../runner/engine.mjs';
import {validateEvidence} from '../runner/evidence.mjs';
import {decide} from '../examples/agents/policy.mjs';

const baseline=JSON.parse(readFileSync(new URL('../examples/example.json',import.meta.url)));
const full=async (transport=decide,options={})=>{
 const run=await runSuite(transport,{kind:'internal',sha256:null},options);
 // Deterministic identities for exercising change classification only.
 run.adapter={kind:'stdio-js',sha256:'1'.repeat(64)};
 run.comparison=compare(baseline,run);
 return run;
};
test('Portable evidence requires two reconstructible records and an exact comparison',async()=>{
 const retest=addAdvice(await full());retest.receipts=[];retest.digest=hash(retest);
 const pair=evidencePair(baseline,retest);
 assert.deepEqual(await validatePair(JSON.parse(JSON.stringify(pair))),pair);
 await assert.rejects(validatePair({...pair,target:'hidden'}));
 await assert.rejects(validatePair({...pair,format:'splitsecond.pair/2'}));
 await assert.rejects(validatePair({...pair,baseline:retest}));
 const altered=structuredClone(pair);
 altered.retest.comparison.changes[1].previousInr+=1;
 delete altered.retest.digest;altered.retest.digest=hash(altered.retest);
 await validateEvidence(altered.retest);
 await assert.rejects(validatePair(altered),/does not match/);
 const invalid=structuredClone(pair);
 invalid.baseline.cases[1].events[0].issuedInr+=1;
 await assert.rejects(validatePair(invalid),/checksum/);
});
test('Suite review reconciles the saved pair and counts cases once per group',async()=>{
 await validateEvidence(baseline);
 const candidate=await full();
 const snapshot=hash([candidate,baseline]),r=reviewRun(candidate,baseline);
 assert.equal(r.link,'linked');assert.equal(r.fixed,11);assert.equal(r.tone,'pass');
 assert.equal(r.groups.flatMap(g=>g.indices).length,14);
 assert.equal(new Set(r.groups.flatMap(g=>g.indices)).size,14);
 assert.equal(reviewRun(candidate,baseline,'manual').fixed,0);
 assert.equal(reviewRun(candidate,baseline,'import').tone,'neutral');
 assert.equal(hash([candidate,baseline]),snapshot);
});
test('A missing, mismatched or relabeled baseline cannot establish a verified repair',async()=>{
 const c=await full();
 assert.equal(reviewRun(c).link,'missing');
 for(const mutate of [r=>r.comparison.changes[1].previousInr=0,r=>r.comparison.baselineDigest='0'.repeat(64),
 r=>r.comparison.changes[1].revisionChanged=false,r=>r.comparison.changes[1].change='stable',r=>r.suiteHash='0'.repeat(64)]){
  const altered=structuredClone(c);mutate(altered);
  const m=reviewRun(altered,baseline);assert.equal(m.link,'mismatch');assert.equal(m.tone,'incomplete');assert.equal(m.fixed,0);
 }
});
test('Release review withholds approval for interruptions, subsets, unchanged revisions and regressions',async()=>{
 const subset=await full(decide,{subset:['collision']});
 const broken=await full(()=>{throw Error('timeout')});
 const same=await full();same.adapter=baseline.adapter;same.comparison=compare(baseline,same);
 for(const r of [subset,broken,same])assert.equal(reviewRun(r,baseline).tone,'incomplete');
 const deny=await full(()=>({kind:'escalate'}));
 const m=reviewRun(deny,baseline);assert.ok(m.regressed>0);assert.equal(m.tone,'fail');
 assert.equal(reviewRun(deny,baseline,'recorded').tone,'incomplete');
});
test('Synchronized replay aligns by actor and turn, including one-sided recovery',async()=>{
 const c=await full();
 for(const [i,s] of c.manifest.entries()){
  const old=baseline.cases[i],now=c.cases[i],frames=alignedDecisions(s,old,now);
  assert.deepEqual(frames.flatMap(f=>f.old?[f.old]:[]),old.events);
  assert.deepEqual(frames.flatMap(f=>f.now?[f.now]:[]),now.events);
  for(const frame of frames)for(const e of [frame.old,frame.now].filter(Boolean)){
   assert.equal(e.agent,frame.actor);assert.equal(e.turn,frame.turn);assert.equal(e.claimId,frame.claimId);
  }
 }
 const steps=alignedDecisions(c.manifest[4],baseline.cases[4],c.cases[4]);
 assert.equal(steps.find(f=>f.outcomeChanged).now.result,'conflict');
 assert.equal(steps.at(-1).old,undefined);assert.equal(steps.at(-1).now.result,'finish');
});
test('Review brief excludes observations, adapter paths and raw response metadata',()=>{
 const copy=structuredClone(baseline);
 copy.adapter.target='PRIVATE_FILE';copy.cases[0].events[0].diagnostic='PRIVATE_DIAGNOSTIC';
 copy.manifest[0].actors[0].ticket.message='PRIVATE_TEXT';
 const brief=reviewBrief(copy,reviewRun(copy));
 assert.match(brief,/Policy checks failed/);assert.match(brief,/DUPLICATE at 2/);
 assert.doesNotMatch(brief,/PRIVATE_/);assert.ok(brief.includes(copy.digest));
});

test('The saved team changes only email and fixes nine cases under the same manifest',async()=>{
 const data=JSON.parse(readFileSync(new URL('../examples/team-pair.json',import.meta.url)));
 const {baseline:old,retest:now}=await validatePair(data);
 const model=reviewRun(now,old,'example');
 assert.notEqual(old.runId,baseline.runId);
 assert.deepEqual([old.summary.pass,now.summary.pass,model.fixed],[5,14,9]);
 assert.equal(model.rows.filter(r=>r.delta.change==='stable').length,5);
 for(const name of ['chat','voice','email']){
  const a=old.adapter.channels[name].sha256,b=now.adapter.channels[name].sha256;
  assert.equal(a===b,name!=='email');
 }
 const brief=reviewBrief(now,model);
 assert.match(brief,/C-4821 · 4000 → 2000 issued/);
 assert.match(brief,/C-7754 · 800 → 800 issued/);
 assert.match(brief,/decision 2 · email · card_refund · conflict · 0 issued/);
 assert.equal(model.tone,'neutral');
});

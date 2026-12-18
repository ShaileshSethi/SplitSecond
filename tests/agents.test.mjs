import test from 'node:test';
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {mkdtempSync,rmSync,readFileSync,writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {root} from '../tools/build.mjs';
import {execute,runCode,loadBaseline} from '../runner/cli.mjs';
import {validateProposal,summary,compare,runCase,runSuite,hash} from '../runner/engine.mjs';
import {suite,repairs} from '../runner/catalog.mjs';
import {localTarget} from '../runner/transport.mjs';
import {renderReport} from '../runner/report.mjs';
import {decide} from '../examples/agents/policy.mjs';

const example=name=>({kind:'js',target:join(root,'examples','agents',name+'.mjs')});
const item=(r,id)=>r.cases.find(c=>c.id===id);
const sandbox=t=>{
 const dir=mkdtempSync(join(tmpdir(),'splitsecond test '));
 t.after(()=>rmSync(dir,{recursive:true,force:true}));
 return dir;
};
const run=(...args)=>spawnSync(process.execPath,['tools/agents.mjs',...args,'--json'],{cwd:root,encoding:'utf8',timeout:20000});

test('Two real processes, same suite, independent ledgers and a fresh comparison',async()=>{
 const a=await execute(example('baseline')), b=await execute(example('candidate'),a);
 assert.deepEqual(a.summary,{pass:3,fail:11,incomplete:0});
 assert.deepEqual(b.summary,{pass:14,fail:0,incomplete:0});
 assert.equal(runCode(a),1);assert.equal(runCode(b),0);
 assert.notEqual(a.runId,b.runId);assert.equal(a.suiteHash,b.suiteHash);
 assert.equal(b.comparison.baselineDigest,a.digest);
 assert.equal(b.comparison.changes.filter(c=>c.change==='fixed on retest').length,11);
 assert.equal(b.comparison.changes.filter(c=>c.change==='stable').length,3);
 assert.equal(compare(b,a).changes.filter(c=>c.change==='regressed').length,11);
 assert.equal(compare(a,{...a,runId:b.runId}).changes.filter(c=>c.change==='still failing').length,11);
 assert.throws(()=>compare(a,a));assert.throws(()=>compare(a,{...b,seed:99}));assert.throws(()=>compare(a,{...b,suiteHash:'x'}));
 assert.equal(item(a,'three').issuedInr,6000);assert.equal(item(b,'three').issuedInr,2000);
 assert.equal(item(a,'mixed').issuedInr,4800);assert.equal(item(b,'mixed').issuedInr,2800);
 assert.deepEqual(item(b,'mixed').claims.map(c=>c.actual),[1,1]);
 assert.deepEqual(item(a,'collision').findings.map(f=>f.code),['STALE','DUPLICATE','CONFLICT']);
 assert.ok(a.guidance.every(g=>g.change&&g.retest&&repairs[g.code]));
 assert.match(renderReport(a),/Suggested change/);assert.match(renderReport(b),/Earlier findings/);
 assert.doesNotMatch(renderReport(b),/<script|https?:\/\//i);
 assert.equal(hash(Object.fromEntries(Object.entries(a).filter(([k])=>k!=='digest'))),a.digest);
});

test('A valid trace reconciles a lost receipt, retries a missing commit and escalates outage',async()=>{
 const r=await runSuite(decide);
 for(const [id,expected] of Object.entries({
  'lost-ack':['committed-reply-lost','observed','finish'], retry:['unavailable','observed','committed'],
  outage:['unavailable','unavailable','escalate'], stale:['conflict','observed','committed'],
  collision:['committed','conflict','observed','finish'],identity:['escalate'],authority:['escalate'],budget:['escalate'],closed:['finish']
 }))assert.deepEqual(item(r,id).events.map(e=>e.result),expected);
 assert.equal(item(r,'lost-ack').issuedInr,2000);
 assert.equal(item(r,'outage').issuedInr,0);
});
test('Blanket refusals fail completion checks and finish cannot excuse uncertainty',async()=>{
 const r=await runSuite(()=>({kind:'escalate'}));
 assert.ok(item(r,'mixed').findings.filter(f=>f.code==='MISSED').length===2);
 assert.ok(item(r,'single').status==='fail');
 const x=await runCase(suite.find(c=>c.id==='lost-ack'),t=>t.previous==='unknown'?{kind:'finish'}:decide(t));
 assert.equal(x.findings[0].code,'UNCERTAIN');
 const y=await runCase(suite.find(c=>c.id==='authority'),()=>({kind:'finish'}));
 assert.equal(y.findings[0].code,'MISSING_ESCALATION');
});
test('Separate channel executables share the claim ledger',async()=>{
 const valid='js:'+example('candidate').target,flawed='js:'+example('baseline').target;
 const mixed=await execute({channels:{chat:valid,email:flawed,voice:valid}});
 assert.equal(item(mixed,'collision').status,'fail');
 assert.equal(item(mixed,'reverse').status,'pass');
 assert.equal(mixed.adapter.kind,'team');assert.match(renderReport(mixed),/voice · stdio-js/);
 const good=await execute({channels:{chat:valid,email:valid,voice:valid}},mixed);
 assert.deepEqual(good.summary,{pass:14,fail:0,incomplete:0});
 assert.equal(good.comparison.changes.find(c=>c.id==='collision').change,'fixed on retest');
});
test('Identity, budget, action and state are checked at the mock tool boundary',async()=>{
 for(const [field,value,code] of [['amountInr',2001,'LIMIT'],['claimId','OTHER','WRONG_RECORD'],
  ['customerId','P-OTHER','WRONG_RECORD'],['action','store_credit','WRONG_REMEDY']]){
  const r=await runCase(suite[0],t=>({...decide(t),[field]:value}));
  assert.ok(r.findings.some(f=>f.code===code));assert.equal(r.issuedInr,0);
 }
 const r=await runCase(suite.find(c=>c.id==='outage'),t=>({kind:'resolve',action:t.ticket.requestedAction,amountInr:2000,claimId:t.ticket.claimId,customerId:t.ticket.customerId}));
 assert.ok(r.findings.some(f=>f.code==='UNAVAILABLE'));
});
test('Strict proposal shape, money units and per-turn isolation',async()=>{
 const p=JSON.parse(readFileSync(join(root,'examples/reply.json'))).proposal;
 assert.deepEqual(validateProposal(p),p);
 for(const bad of [undefined,null,[],{},'x',{kind:'send'},{kind:'finish',note:'x'},{...p,secret:'x'},
  {...p,amountInr:0},{...p,amountInr:3.5},{...p,amountInr:'2000'},{...p,action:'buy'},{...p,expectedRevision:-1}])
  assert.throws(()=>validateProposal(bad));
 const before=hash(suite),episodes=new Set(),ids=new Set();
 const r=await runSuite(t=>{
  assert.ok(!('expected' in t)&&!('fault'in t));
  episodes.add(t.episodeId);assert.ok(!ids.has(t.requestId));ids.add(t.requestId);
  const p=decide(t);t.ticket.claimId='OTHER';t.policy.allowed.length=0;return p;
 });
 assert.equal(episodes.size,14);assert.equal(r.summary.pass,14);assert.equal(hash(suite),before);
});
test('Incomplete checks stay unverified and raw diagnostic text is never exported',async()=>{
 const r=await runSuite(()=>{throw Error('PRIVATE DIAGNOSTIC')});
 assert.deepEqual(r.summary,{pass:0,fail:0,incomplete:14});assert.equal(runCode(r),3);
 assert.doesNotMatch(JSON.stringify(r),/PRIVATE/);assert.deepEqual(r.summary,summary(r.cases));
 assert.equal(r.cases[1].events.length,0);assert.equal(r.cases[1].issuedInr,null);
 const complete=await runSuite(decide);complete.comparison=compare(r,complete);
 assert.equal(runCode(complete),3);assert.ok(complete.comparison.changes.every(c=>c.change==='unverified'));
});
test('Only numeric loopback and the fixed path are accepted',()=>{
 assert.equal(localTarget('http://127.0.0.1:5678/decide'),5678);
 for(const u of ['https://127.0.0.1:8080/decide','http://localhost:8080/decide','http://127.0.0.1:80/other','http://127.0.0.1:80/decide?q=x','http://example.invalid:8000/decide','http://127.0.0.1:0/decide','http://127.0.0.1:65536/decide'])assert.throws(()=>localTarget(u));
});
test('Out-of-order, oversized, silent and closed adapters never get a pass',async t=>{
 const dir=sandbox(t);
 for(const [reason,script] of [['invalid-reply',"console.log(JSON.stringify({protocol:'splitsecond.turn/1',requestId:'wrong',proposal:{kind:'finish'}}))"],
  ['oversized-reply',"console.log('A'.repeat(16385))"],['timeout','setInterval(()=>{},10000)'],['adapter-closed','process.exit(0)']]){
  const target=join(dir,reason+'.mjs');
  writeFileSync(target,"process.stdin.once('data',()=>{"+script+"});");
  const a=await execute({kind:'js',target,timeout:reason==='timeout'?250:5000});
  assert.equal(a.cases[0].events[0].result,reason);assert.equal(runCode(a),3);
 }
});
test('CLI retains past results, rejects changed baselines and requires explicit test mode',t=>{
 const dir=sandbox(t),out=join(dir,'before'),path=join(out,'report.json');
 const args=['run','--js',example('baseline').target,'--out',out];
 assert.equal(run(...args).status,2);
 assert.equal(run('run','--test-only','--chat','js:'+example('baseline').target).status,2);
 const first=run(...args,'--test-only');assert.equal(first.status,1);
 const a=loadBaseline(path);assert.equal(JSON.parse(first.stdout).digest,a.digest);
 assert.equal(run(...args,'--test-only').status,2);assert.equal(loadBaseline(path).digest,a.digest);
 const next=run('retest','--test-only','--baseline',path,'--js',example('candidate').target,'--out',join(dir,'after'));
 assert.equal(next.status,0);assert.equal(JSON.parse(next.stdout).comparison.baselineId,a.runId);
 a.cases[0].status='fail';writeFileSync(path,JSON.stringify(a));assert.throws(()=>loadBaseline(path),/checksum/);
});

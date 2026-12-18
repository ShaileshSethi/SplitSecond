import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,appendFileSync,readFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {spawnSync} from 'node:child_process';
import {join} from 'node:path';
import {once} from 'node:events';
import {client} from '../runner/mcp.mjs';
import {execute,checkConnection} from '../runner/cli.mjs';
import {validateEvidence} from '../runner/evidence.mjs';
import {reference} from '../runner/suites.mjs';
import {parseCsv,audit,csvCell,standard} from '../src/records.mjs';
import {decide} from '../examples/agents/policy.mjs';
import {runSuite} from '../runner/engine.mjs';
import {connect} from '../runner/transport.mjs';
import {pathToFileURL} from 'node:url';
const dir=mkdtempSync(join(tmpdir(),'Splitsecond fresh folder '));
process.env.SPLITSECOND_DATA=join(dir,'app data');
const {register,lookup,put}=await import('../runner/registry.mjs');
const program=(name,text)=>{
 const file=join(dir,name+'.mjs');writeFileSync(file,text);return file;
};
const example={kind:'js',target:'examples/agents/candidate.mjs'};
const invoke=(cmd,...args)=>spawnSync(process.execPath,[cmd,...args],{encoding:'utf8',timeout:30000,maxBuffer:8e6});
const one={...reference,name:'One',cases:['single']};
test('MCP lifecycle and closed schemas prevent cross-claim reads and duplicate calls',async t=>{
 const c=client();t.after(()=>c.close());
 await assert.rejects(c.rpc('tools/list'),{rpc:-32002});
 const {tools}=await c.init();assert.equal(tools.length,4);
 assert.deepEqual(await c.rpc('ping'),{});
 await assert.rejects(c.rpc('bad'),{rpc:-32601});
 const call=(name,args)=>c.rpc('tools/call',{name,arguments:args});
 for(const [name,args] of [['real',{}],['claim_finish',{actor:'chat-1'}],['claim_inspect',{}],['claim_resolve',{amountInr:'100'}]])
  await assert.rejects(call(name,args),{rpc:-32602});
 assert.equal((await call('claim_inspect',{claimId:'Other'})).isError,true);
 const read=await call('claim_inspect',{claimId:'C-4821'});
 assert.equal(read.structuredContent.effects,0);
 const request={claimId:'C-4821',customerId:'P-21',action:'card_refund',amountInr:2000};
 const reply=await call('claim_resolve',request);
 assert.equal(reply.structuredContent.effects,1);
 assert.equal((await call('claim_resolve',request)).isError,true);
 const exit=once(c.proc,'exit');c.proc.stdin.end();await exit;
});
test('MCP driver follows the same ledger as stdio, including stale writes and uncertain outcomes',async()=>{
 const normalized=r=>r.cases.map(c=>[c.id,c.claims,c.status,c.findings,c.events.map(({requestId,...e})=>e)]);
 for(const v of ['baseline','candidate']){
  const result=await execute({kind:'mcp-js',target:'examples/agents/'+v+'.mjs'});
  const direct=v==='baseline'?JSON.parse(readFileSync('examples/example.json')):await runSuite(decide);
  assert.deepEqual(normalized(result),normalized(direct));
  assert.equal(result.receipts.length,result.cases.flatMap(c=>c.events).length);await validateEvidence(result);
 }
});
test('Process, unsolicited lines, missing newline, protocol error, readiness independent of policy',async()=>{
 const correct="JSON.stringify({protocol:t.protocol,requestId:t.requestId,proposal:{kind:'finish'}})";
 for(const script of ['console.log("bad")','process.exit(1)','console.log('+correct+'+"\\n"+'+correct+')','process.stdout.write('+correct+');setInterval(()=>{},9999)','console.log(JSON.stringify({protocol:"v0",requestId:t.requestId,proposal:{kind:"finish"}}))']){
  const target=program('broken',"process.stdin.once('data',b=>{const t=JSON.parse(b);"+script+"})");
  const r=await execute({kind:'js',target,timeout:600});assert.equal(r.summary.incomplete,14);
  await validateEvidence(r);
 }
 const checks=await checkConnection({kind:'js',target:'examples/agents/baseline.mjs'});
 assert(checks.every(x=>x.ready&&x.latency>0));
 const target=program('crash','process.exit(1)');
 assert.equal((await execute({kind:'mcp-js',target})).summary.incomplete,14);
});
test('Operator registration pins bytes in paths with spaces and fresh entry actually receives calls',async()=>{
 const sdk=pathToFileURL(join(process.cwd(),'sdk/javascript.mjs')).href;
 const planner=pathToFileURL(join(process.cwd(),'examples/agents/policy.mjs')).href;
 const wrapper="import {serve} from '"+sdk+"';import {decide} from '"+planner+"';";
 const file=program('local agent',wrapper+"await serve(()=>({kind:'finish'}));");
 const r=register('QA','js',file);
 const a=await execute({...lookup(r.id),definition:one});assert.equal(a.summary.fail,1);
 writeFileSync(file,wrapper+'await serve(decide)');
 assert.throws(()=>lookup(r.id),/changed/);
 const next=register('Reviewed','js',file),b=await execute({...lookup(next.id),definition:one},a);
 assert.equal(b.comparison.changes[0].change,'fixed on retest');
 assert.throws(()=>put('registry',r.id,{}));
 assert.throws(()=>lookup('../outside'));assert(!JSON.stringify(b).includes(dir));
});
test('Release CLI JSON and exit codes 0,1,2,3',()=>{
 const suite=join(dir,'suite.json');writeFileSync(suite,JSON.stringify({...one,cases:['collision']}));
 const crash=register('Error','js',program('exit','process.exit(1)'));
 for(const [id,expected] of [['corrected',0],['example',1],['not-registered',2],[crash.id,3]]){
  const r=invoke('tools/release.mjs',id,'--test-only','--suite',suite);
  assert.equal(r.status,expected,r.stderr);assert(JSON.parse(r.stdout));
 }
});
test('Episode resets, deterministic variation, mixed repeats and one failing case',async()=>{
 const state=program('stateful',"let id;process.stdin.on('data',b=>{let t=JSON.parse(b);if(id&&id!==t.episodeId)process.exit(1);id=t.episodeId;console.log(JSON.stringify({protocol:t.protocol,requestId:t.requestId,proposal:{kind:'escalate'}}))})");
 assert.equal((await execute({kind:'js',target:state})).summary.incomplete,0);
 const d={...reference,name:'Repeated',vary:true,repeats:2};
 const r=await runSuite(decide,undefined,{definition:d});assert.equal(r.summary.pass,r.cases.length);
 const single=await runSuite(t=>t.ticket.customerId==='P-99'?{kind:'finish'}:decide(t));
 assert.equal(single.summary.fail,1);
});
test('Records mapping, reformatted IDs, formula neutralization and limits',()=>{
 const text=readFileSync('examples/csv/records.csv','utf8').replace('channel','origin').replaceAll('confirmed','OK');
 const r=audit(parseCsv(text),{...standard,columns:{...standard.columns,channel:'origin'},confirmed:'OK'});
 assert.equal(r.excess,2000);
 assert.throws(()=>parseCsv('a,b\n'.repeat(10002)));assert.throws(()=>parseCsv('a,b\n'+','.repeat(80)));
 assert.match(csvCell('  =SUM(1)'),/^"'/);assert.match(csvCell('@xx'),/^"'/);
});
test('Saved decisions are historical only, ordered, bounded and stripped of foreign proposal IDs',async()=>{
 const {replayDecisions}=await import('../runner/recorded.mjs');
 const x=JSON.parse(readFileSync('examples/decisions.json'));
 const r=await replayDecisions(x);assert.equal(r.cases[0].issuedInr,4000);
 assert.equal(r.format,'splitsecond.recording/1');await assert.rejects(validateEvidence(r));
 await assert.rejects(replayDecisions({...x,target:'http://127.0.0.1:1/decide'}));
 await assert.rejects(replayDecisions({...x,decisions:[...x.decisions].reverse()}));
 assert.equal((await replayDecisions({...x,decisions:[]})).summary.incomplete,1);
 x.decisions[0].proposal.claimId='Confidential';
 assert(!JSON.stringify(await replayDecisions(x)).includes('Confidential'));
});
test('One adverse repeat stays visible and changed or unknown versions never verify',async()=>{
 const {variability}=await import('../runner/suites.mjs');
 const {compare}=await import('../runner/engine.mjs');
 const definition={...one,repeats:3};let count=0;
 const stub={kind:'loopback-http',sha256:null};
 const a=await runSuite(t=>++count===2?{kind:'finish'}:decide(t),stub,{definition});
 const b=await runSuite(decide,stub,{definition});
 assert.deepEqual(variability(a.cases),[['single',['pass','fail','pass']]]);
 assert.equal(compare(a,b).changes[1].change,'unverified');
 for(const alter of [{timeout:1000},{rulesVersion:'other'},{seed:2},{manifest:[]},{definition:{...definition,repeats:1}}])
  assert.throws(()=>compare(a,{...b,...alter}));
});
test('Missing interpreter stays incomplete, MCP cancellations and client crashes stop owned sessions',async()=>{
 const r=await execute({kind:'python',target:'examples/agents/candidate.py',python:join(dir,'absent-python.exe')});
 assert.equal(r.summary.incomplete,14);
 const control=new AbortController();
 const x=await execute({kind:'mcp-js',target:example.target,signal:control.signal,progress:p=>{if(p.done===1)control.abort()}});
 assert.equal(x.summary.incomplete,13);await validateEvidence(x);
 const c=client({bound:true});
 try{
  await c.init();
  const ans=await c.rpc('tools/call',{name:'claim_finish',arguments:{}});
  assert.equal(ans.isError,true);
  c.send({method:'notifications/cancelled',params:{requestId:'absent'}});
  await c.rpc('ping');
  const closed=once(c.proc,'exit');c.proc.kill();await closed;
  await assert.rejects(c.rpc('ping'));
 }finally{c.close()}
});

import {validateEvidence} from './evidence.mjs';
import {plan} from './engine.mjs';
import {runCase} from './ledger.mjs';
import {suite} from './catalog.mjs';
import {mkdirSync,readFileSync,statSync,writeFileSync,existsSync} from 'node:fs';
import {randomUUID} from 'node:crypto';
import {resolve,join} from 'node:path';
import {connect,connectTeam} from './transport.mjs';
import {addAdvice,compare,runSuite,hash} from './engine.mjs';
import {renderReport} from './report.mjs';
const usage=`Splitsecond · local adapter tests
  node tools/agents.mjs demo
  node tools/agents.mjs run --js examples/agents/baseline.mjs --test-only --out runs/before
  node tools/agents.mjs retest --baseline runs/before/report.json --js examples/agents/candidate.mjs --test-only --out runs/after
For a team use --chat js:CHAT_FILE --email python:EMAIL_FILE --voice js:VOICE_FILE.
Instead of --js FILE, use --python FILE [--python-bin PATH] or --http http://127.0.0.1:PORT/decide.
Options: --suite FILE, --mcp-js FILE or --mcp-python FILE, --image sha256:ID, --timeout-ms 5000, --out NEW_DIRECTORY, --json. Test only a trusted, offline,
decision-only adapter with no credentials. This runner is not an OS sandbox.
Exit code 0 clean, 1 policy finding, 2 usage or input, 3 incomplete.`;
export function runCode(report){
 if(report.partial||report.summary.incomplete||report.comparison?.changes.some(c=>c.change==='unverified'))return 3;
 return report.summary.fail?1:0;
}
function flags(args){
 const out=Object.create(null);
 for(let i=0;i<args.length;i++){
  const k=args[i];
  if(!/^--(js|python|http|mcp-js|mcp-python|suite|image|chat|email|voice|python-bin|timeout-ms|out|test-only|json|baseline)$/.test(k)||Object.hasOwn(out,k))throw Error('Unknown or repeated flag. Use --help.');
  if(k==='--test-only'||k==='--json')out[k]=true;
  else{const val=args[++i];if(!val||val.startsWith('--'))throw Error('Missing flag value.');out[k]=val}
 }
 return out;
}
export function loadBaseline(path){
 if(statSync(path).size>12*1024*1024)throw Error('Baseline exceeds 12 MiB.');
 let r;try{r=JSON.parse(readFileSync(path,'utf8'))}catch{throw Error('Invalid baseline JSON.')}
 const {digest,...data}=r??{};
 if(!digest||hash(data)!==digest)throw Error('Baseline checksum mismatch. Use an unmodified local report.');
 compare(data,{...data,runId:randomUUID()});
 return r;
}

export async function checkConnection(options){
 const t=options.channels?connectTeam(options):connect(options);
 const checks=[];
 try{
  for(const channel of ['chat','email','voice']){
   const fixture=structuredClone(suite[0]);
   fixture.actors=[structuredClone(suite[3].actors.find(a=>a.actor.channel===channel))];
   const start=performance.now();
   // Discard policy scoring here. The first real proposal is enough to test the protocol.
   const result=await runCase(fixture,t.decide,undefined,{maxTurns:1,seed:47202});
   const error=result.events[0].error;
   checks.push({channel,ready:!error,latency:Math.round(performance.now()-start),error});
   t.reset();
   if(options.signal?.aborted)break;
  }
  return checks;
 }finally{t.close()}
}
export async function execute(options,baseline){
 const settings={...options,definition:options.definition??baseline?.definition};
 if(baseline){
  await validateEvidence(baseline);
  if(baseline.partial||baseline.suiteHash!==plan(settings).suiteHash)throw Error('Changed manifest or limits. Create a fresh baseline.');
  if(options.partial)settings.subset=baseline.cases.filter(x=>x.status==='fail').map(c=>c.id);
 }
 const receipts=[];
 settings.receipt=x=>receipts.push(x);
 const t=options.channels?connectTeam(settings):connect(settings);
 try{
  const run=addAdvice(await runSuite(t.decide,t.identity,{...settings,reset:t.reset}));
  run.receipts=receipts;
  if(baseline)run.comparison=compare(baseline,run);
  run.digest=hash(run);
  return run;
 }finally{t.close()}
}
export function save(report,dir){
 if(existsSync(dir))throw Error('Output folder already exists. Pick a fresh directory.');
 mkdirSync(dir,{recursive:true});
 writeFileSync(join(dir,'report.json'),JSON.stringify(report,null,2)+'\n',{flag:'wx'});
 writeFileSync(join(dir,'report.html'),renderReport(report),{flag:'wx'});
}
function display(report,dir){
 const c=report.summary;
 console.log(c.pass+' passed / '+c.fail+' failed / '+c.incomplete+' incomplete');
 for(const item of report.cases.filter(x=>x.status!=='pass'))
  console.log(' ',item.id,item.status,item.findings.map(f=>f.code).join(', '));
 if(report.comparison) for(const row of report.comparison.changes.filter(x=>x.change!=='stable'))console.log(' ',row.id,'→',row.change);
 console.log('Open',join(dir,'report.html'));
}
export async function main(args,root){
 const [mode,...rest]=args;
 if(!mode||mode==='--help'||mode==='help'){console.log(usage);return 0}
 const o=flags(rest),json=o['--json'],dir=resolve(o['--out']??join('runs',mode+'-'+randomUUID().slice(0,8)));
 if(existsSync(dir))throw Error('Output folder already exists. Pick a fresh directory.');
 if(mode==='demo'){
  if(Object.keys(o).some(k=>!['--json','--out'].includes(k)))throw Error('Demo supports only --json and --out.');
  const local=name=>({kind:'js',target:join(root,'examples','agents',name+'.mjs')});
  const before=await execute(local('baseline'));
  save(before,join(dir,'baseline'));
  const after=await execute(local('candidate'),before);
  save(after,join(dir,'candidate'));
  if(json)console.log(JSON.stringify({before,after}));
  else{
   console.log('1. Deliberately flawed example');display(before,join(dir,'baseline'));
   console.log('2. Fresh candidate run');display(after,join(dir,'candidate'));
  }
  if(before.summary.incomplete||after.summary.incomplete)return 3;
  return before.summary.fail===11&&after.summary.fail===0?0:1;
 }
 if(!['run','retest'].includes(mode)||!o['--test-only'])throw Error('Select run or retest. Confirm a trusted dry-run adapter with --test-only. Use --help.');
 const kinds=['js','python','http','mcp-js','mcp-python'].filter(k=>o['--'+k]);
 const team=['chat','email','voice'].filter(k=>o['--'+k]);
 const channels=team.length?Object.fromEntries(team.map(k=>[k,o['--'+k]])):undefined;
 if(!(team.length===3&&!kinds.length||!team.length&&kinds.length===1))throw Error('Select one adapter or a complete team of three. Use --help.');
 if(o['--python-bin']&&!o['--python']&&!o['--mcp-python']&&!team.some(k=>o['--'+k].startsWith('python:')))throw Error('Select a Python adapter to use --python-bin.');
 if((mode==='retest')!==Boolean(o['--baseline']))throw Error('Supply a baseline only with retest.');
 const before=mode==='retest'?loadBaseline(o['--baseline']):undefined;
 const definition=o['--suite']?readDefinition(o['--suite']):undefined;
 const controller=new AbortController();
 process.once('SIGINT',()=>controller.abort());
 const report=await execute({channels,definition,image:o['--image'],signal:controller.signal,kind:kinds[0],target:o['--'+kinds[0]],timeout:Number(o['--timeout-ms']??before?.timeout??5000),python:o['--python-bin']},before);
 save(report,dir);
 if(json)console.log(JSON.stringify(report));else display(report,dir);
 return runCode(report);
}

export function readDefinition(path){
 if(statSync(path).size>65536)throw Error('Suite exceeds 64 KiB.');
 try{return JSON.parse(readFileSync(path,'utf8'))}catch{throw Error('Invalid suite JSON.')}
}

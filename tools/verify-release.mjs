import {mkdtempSync,readFileSync,mkdirSync,lstatSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {spawn,spawnSync} from 'node:child_process';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import {root} from './build.mjs';
import {contents,expected} from './package.mjs';
import {chrome,output} from '../tests/chrome.mjs';
const work=mkdtempSync(join(tmpdir(),'Splitsecond clean extractions '));
mkdirSync(output,{recursive:true});
function cmd(cwd,file,args){
 const result=spawnSync(file,args,{cwd,windowsHide:true,encoding:'utf8',timeout:150000,maxBuffer:16e6});
 if(result.status!==0)throw Error(result.error?.message??(result.stderr+result.stdout).slice(-1500));
 return result.stdout;
}
const node=(dir,...args)=>cmd(dir,process.execPath,args);
for(const kind of Object.keys(contents)){
 const dir=join(work,kind+' clean copy'),file=join(root,'dist','Splitsecond-'+kind+'.zip');
 const project=join(dir,'Splitsecond'),entries=expected(kind);
 mkdirSync(dir);
 // GNU tar cannot read ZIP. Prefer Info-ZIP on Linux, retaining bsdtar elsewhere.
 const unzip=process.platform==='linux'&&spawnSync('unzip',['-v'],{stdio:'ignore'}).status===0;
 const lines=(unzip?cmd(dir,'unzip',['-Z1',file]):cmd(dir,'tar',['-tf',file])).trim().split(/\r?\n/);
 assert.deepEqual(lines,[...entries.keys()].map(f=>'Splitsecond/'+f));
 if(unzip)cmd(dir,'unzip',['-q',file]);else cmd(dir,'tar',['-xf',file]);
 for(const [path,b] of entries){
  const x=join(project,path);
  assert(lstatSync(x).isFile());assert(readFileSync(x).equals(b),path);
 }
 console.log(kind,entries.size,'file names and bytes verified.');
 if(kind==='Offline'){
  const b=await chrome();
  try{
   await b.send('Network.emulateNetworkConditions',{offline:true,latency:0,downloadThroughput:-1,uploadThroughput:-1});
   await b.size(1366,768);await b.load(pathToFileURL(join(project,'index.html')).href);
   await b.click('examplePair');await b.wait('source==="example"&&assessment.link==="linked"&&assessment.fixed===11');
   await b.click('tile:4');await b.click('compareReplay');
   assert(await b.js('activeCase().claims[1].issuedInr===800&&frames[frameIndex].now.result==="conflict"'));
   await b.click('dismiss');await b.click('examplePair');await b.wait('current.summary.fail===11');
   await b.click('workspaceMenu');await b.click('go:sim');await b.click('guard');assert(await b.js('guard&&runs.length===6&&outcome().issuedInr===2000'));
   await b.click('workspaceMenu');await b.click('go:records');await b.click('csv:records');await b.js('document.querySelector("#one").click()');
   await b.click('audit');assert(await b.js('records.total===4800&&records.excess===2000'));
   await b.click('go:tests');await b.upload('import',join(project,'examples','decisions.json'));
   await b.wait('source==="recorded"&&current.cases[0].issuedInr===4000');
   assert.deepEqual(b.errors,[]);assert(!b.network.some(x=>x.startsWith('http')));
   console.log('Portable comparison, simulator, records and historical decisions verified offline.');
  }finally{await b.close()}
 }else if(kind==='Source'){
  node(project,'tools/build.mjs');
  assert(readFileSync(join(project,'index.html')).equals(entries.get('index.html')));
  console.log(node(project,'tools/accept-m1.mjs').trim().split('\n').at(-1));
  console.log(node(project,'tools/check.mjs').trim().split('\n').slice(-8).join('\n'));
  node(project,'tools/package.mjs');
  for(const k of Object.keys(contents)){
   const name='Splitsecond-'+k+'.zip';
   assert(readFileSync(join(root,'dist',name)).equals(readFileSync(join(project,'dist',name))),name);
  }
  console.log('Clean Source regenerated identical viewer and archives.');
 }else{
  const localData=join(work,'separate writable storage');
  const win=process.platform==='win32';
  if(win){
   const missing=spawnSync(process.env.ComSpec,['/d','/c','Start-Splitsecond.cmd','--no-open'],{
    cwd:project,encoding:'utf8',env:{SystemRoot:process.env.SystemRoot,PATH:join(work,'no runtime')},windowsHide:true,timeout:8000,input:'x\n'});
   assert.equal(missing.status,2);assert.match(missing.stdout,/needs Node.js 20/);
   console.log('Missing Node handled by Windows launcher.');
  }
  const proc=spawn(win?process.env.ComSpec:process.execPath,win?['/d','/c','Start-Splitsecond.cmd','--no-open']:['tools/start.mjs','--no-open'],
   {cwd:project,windowsHide:true,stdio:['ignore','pipe','inherit'],env:{...process.env,SPLITSECOND_DATA:localData}});
  const exited=once(proc,'exit');
  let origin,headers;
  try{
   const [str]=await once(proc.stdout,'data',{signal:AbortSignal.timeout(12000)});
   origin=str.toString().match(/http:\/\/127\.0\.0\.1:\d+/)[0];
   const page=await (await fetch(origin)).text();
   headers={origin,'x-session':page.match(/const boot='([a-f0-9]+)'/)[1],'content-type':'application/json'};
   const api=async body=>await(await fetch(origin+'/api',{headers,method:'POST',body:JSON.stringify(body)})).json();
   assert.equal((await api({action:'init'})).registry.length,4);
   const body={action:'run',ids:['corrected'],ack:true,partial:false,baseline:null,timeout:5000,definition:JSON.parse(entries.get('examples/reference.json'))};
   let state=await api(body);
   for(let n=0;state.busy&&n<160;n++){await new Promise(r=>setTimeout(r,200));state=await api({action:'status'})}
   assert.equal(state.pass,14,state.error);assert(state.runId);
  }finally{
   if(headers)await fetch(origin+'/api',{headers,method:'POST',body:'{"action":"shutdown"}'});
   else proc.kill();
   await exited;
  }
  if(Number(process.versions.node.split('.')[0])>=24){
   const store=join(work,'write access only here');
   mkdirSync(store);
   const restricted=spawnSync(process.execPath,['--permission','--allow-fs-read=*','--allow-fs-write='+store,'--allow-child-process','tools/release.mjs','corrected','--test-only'],{
    cwd:project,env:{...process.env,SPLITSECOND_DATA:store},encoding:'utf8',windowsHide:true,timeout:30000});
   assert.equal(restricted.status,0,restricted.stderr+restricted.stdout.slice(0,200));
   assert.equal(JSON.parse(restricted.stdout).summary.pass,14);
   console.log('Node writes restricted to alternate data directory passed.');
  }
  const demo=JSON.parse(node(project,'tools/agents.mjs','demo','--json'));
  assert.equal(demo.before.summary.pass,3);assert.equal(demo.after.summary.pass,14);
  assert.equal(demo.after.comparison.baselineId,demo.before.runId);
  console.log('Launcher, alternate storage, real suite, shutdown and fresh 3 → 14 demo passed.');
 }
}

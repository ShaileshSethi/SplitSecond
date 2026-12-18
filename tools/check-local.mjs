import assert from 'node:assert/strict';
import http from 'node:http';
import {mkdtempSync,writeFileSync,appendFileSync,readFileSync} from 'node:fs';
import {once} from 'node:events';
import {spawn} from 'node:child_process';
import {createInterface} from 'node:readline';
import {setTimeout as wait} from 'node:timers/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execute} from '../runner/cli.mjs';
import {reference} from '../runner/suites.mjs';
const dir=process.env.SPLITSECOND_DATA=mkdtempSync(join(tmpdir(),'Local app checks '));
const {start}=await import('./start.mjs');
const {register,put}=await import('../runner/registry.mjs');
const app=await start();
const origin=app.origin;
function request({host,path='/api',method='POST',headers,body='{}'}={}){
 return new Promise((resolve,reject)=>{
  const req=http.request(origin+path,{method,agent:false,headers:{...host?{Host:host}:{},...headers}},res=>{
   let text='';res.setEncoding('utf8');res.on('data',x=>text+=x);res.on('end',()=>resolve({status:res.statusCode,text,h:res.headers}));
  });
  req.on('error',reject);req.end(body);
 });
}
try{
 const page=await request({path:'/',method:'GET'});
 assert.equal(page.status,200);assert.match(page.h['content-security-policy'],/frame-ancestors 'none'/);
 assert.equal(page.h['access-control-allow-origin'],undefined);
 const token=page.text.match(/const boot='([a-f0-9]{64})'/)[1];
 const headers={'x-session':token,origin,'content-type':'application/json'};
 for(const opts of [{},{host:'localhost'},{path:'/../README.md',method:'GET'},{method:'OPTIONS'},{method:'GET'},{headers:{...headers,origin:'http://example.invalid'}},{headers:{...headers,'x-session':'wrong'}},{headers:{...headers,'content-type':'text/plain'}}]){
  const res=await request(opts);assert.equal(res.status,403);
 }
 assert.equal((await request({headers,body:' '.repeat(65537)})).status,413);
 const api=obj=>request({headers,body:JSON.stringify(obj)});
 const startJob={action:'run',ids:['corrected'],definition:reference,partial:false,ack:true,timeout:5000,baseline:null};
 for(const invalid of [{...startJob,ids:['../example']},{...startJob,ack:false},{...startJob,target:'x'},{...startJob,definition:{...reference,path:'x'}}])
  assert.equal((await api(invalid)).status,400);
 const startState=await api({action:'init'});assert.equal(startState.status,200);assert(!startState.text.includes(token));
 put('history','wrong-id',JSON.parse(readFileSync('examples/example.json','utf8')));
 const mismatch=await api({action:'read',id:'wrong-id'});
 assert.equal(mismatch.status,400);
 assert.match(mismatch.text,/record ID/);
 await api(startJob);
 assert.equal((await api(startJob)).status,400);
 const closed=once(app.server,'close');
 await api({action:'shutdown'});await closed;await app.finished();
 console.log('Loopback only, host, origin, methods, CSP, session, bounded body, data isolation, shutdown passed.');
}finally{app.shutdown()}
for(const code of [200,302]){
 let received=0;
 const server=http.createServer((req,res)=>{
  received++;
  res.writeHead(code,{'Content-Type':'application/json',Location:'/decide',...(code===302?{'X-Splitsecond-Episode':req.headers['x-splitsecond-episode']}:{})}).end('{}');
 });
 server.listen(0,'127.0.0.1');await once(server,'listening');
 try{
  const r=await execute({kind:'http',target:'http://127.0.0.1:'+server.address().port+'/decide'});
  assert.equal(r.summary.incomplete,14);assert.equal(r.cases[0].events[0].error,code===302?'invalid-reply':'reset-required');
  assert.equal(received,1);
 }finally{server.close()}
}
const file=join(dir,'watch me.mjs'),definition=join(dir,'suite.json');
writeFileSync(file,"process.stdin.on('data',b=>{const t=JSON.parse(b);console.log(JSON.stringify({requestId:t.requestId,protocol:t.protocol,proposal:{kind:'escalate'}}))})");
writeFileSync(definition,JSON.stringify({...reference,name:'Watch',cases:['single']}));
const record=register('Watch','js',file);
const watcher=spawn(process.execPath,['tools/release.mjs',record.id,'--suite',definition,'--test-only','--watch'],{stdio:['ignore','pipe','inherit'],windowsHide:true});
try{
 const lines=[];createInterface({input:watcher.stdout}).on('line',line=>lines.push(JSON.parse(line)));
 const until=async n=>{for(let i=0;i<100&&lines.length<n;i++)await wait(100);assert.equal(lines.length,n)};
 await until(1);assert.equal(lines[0].summary.fail,1);await wait(1200);assert.equal(lines.length,1);
 for(let i=0;i<4;i++)appendFileSync(join(dir,'recheck'),'x');
 await until(2);assert.notEqual(lines[0].runId,lines[1].runId);
 appendFileSync(file,'\n// change');
 await until(3);assert.match(lines[2].error,/changed/);await wait(1400);assert.equal(lines.length,3);
 console.log('Watch trigger, debounce, fresh reports, immutable approval and no output loop passed.');
}finally{watcher.kill()}

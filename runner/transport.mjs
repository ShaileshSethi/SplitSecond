import {client} from './mcp.mjs';
import {validateProposal} from './ledger.mjs';
import {realpathSync} from 'node:fs';
import {isolated} from './isolation.mjs';
// User-selected trusted adapters only. This is not an OS sandbox.
import {spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {statSync,readFileSync} from 'node:fs';
import http from 'node:http';
import {resolve,extname} from 'node:path';
import {protocol} from './catalog.mjs';
const limit=16*1024;
function decode(raw,req){
 let v;
 try{v=JSON.parse(raw)}catch{throw Error('invalid-reply')}
 if(!v||v.requestId!==req.requestId||v.protocol!==protocol||Object.keys(v).length!==3||!Object.hasOwn(v,'proposal'))throw Error('invalid-reply');
 return v.proposal;
}
export function localTarget(s){
 const m=/^http:\/\/127\.0\.0\.1:([1-9][0-9]{0,4})\/decide$/.exec(s);
 if(!m||+m[1]>65535)throw Error('Use http://127.0.0.1:PORT/decide only.');
 return Number(m[1]);
}
function httpTransport(url,timeout) {
 const port=localTarget(url);let cancel;
 return {identity:{kind:'loopback-http',sha256:null},close(){cancel?.()},decide(req){
  return new Promise((ok,no)=>{
   const data=Buffer.from(JSON.stringify(req));
   let done=false;cancel=()=>end('canceled');
   const request=http.request({hostname:'127.0.0.1',family:4,port,path:'/decide',method:'POST',agent:false,
    headers:{'Content-Type':'application/json','Content-Length':data.length,'X-Splitsecond-Mode':'test-only','X-Splitsecond-Episode':req.episodeId}},res=>{
    if(res.headers['x-splitsecond-episode']!==req.episodeId)return end('reset-required');
    if(res.statusCode!==200||!/^application\/json(?:;|$)/i.test(res.headers['content-type']??''))return end('invalid-reply');
    let count=0;const bytes=[];
    res.on('data',b=>{count+=b.length;if(count>limit)end('oversized-reply');else bytes.push(b)});
    res.on('error',()=>end('adapter-error'));
    res.on('end',()=>{try{end(null,decode(new TextDecoder('utf8',{fatal:true}).decode(Buffer.concat(bytes)),req))}catch{end('invalid-reply')}});
   });
   const timer=setTimeout(()=>end('timeout'),timeout);
   function end(error,value){
    if(done)return;
    done=true;clearTimeout(timer);request.destroy();
    if(error)no(Error(error));else ok(value);
   }
   request.on('error',()=>end('adapter-error'));request.end(data);
  });
 }};
}
function spawnTransport(kind,name,timeout,python,image,approvedDigest){
 const path=resolve(name),ext=extname(path).toLowerCase();
 if(!statSync(path).isFile()||!(kind==='js'?['.js','.mjs','.cjs']:['.py']).includes(ext))
  throw Error('Supply a trusted JavaScript or Python adapter file.');
 const sha256=createHash('sha256').update(readFileSync(path)).digest('hex');
 if(approvedDigest!==sha256)throw Error('revision-changed');
 const env={};
 for(const k of ['PATH','SystemRoot','WINDIR','TEMP','TMP','TMPDIR','LANG','LC_ALL','PATHEXT'])
  if(process.env[k])env[k]=process.env[k];
 env.PYTHONUTF8='1';env.PYTHONDONTWRITEBYTECODE='1';env.SPLITSECOND_TEST='1';
 const bin=kind==='js'?process.execPath:python;
 const args=kind==='js'?[path]:['-u',path];
 const box=image?isolated(image,path,kind,env):null;
 const child=box?.child??spawn(bin,args,{shell:false,windowsHide:true,stdio:['pipe','pipe','ignore'],env});
 let stopped=false,pending=null,buffer=Buffer.alloc(0);
 function close(reason='adapter-closed'){
  if(stopped)return;
  stopped=true;child.stdin.destroy();child.stdout.destroy();child.kill('SIGKILL');box?.stop();
  if(pending){clearTimeout(pending.timer);pending.reject(Error(reason));pending=null}
 }
 child.once('error',()=>close('adapter-error'));child.once('exit',()=>close());
 child.stdin.on('error',()=>close());child.stdout.on('error',()=>close());
 child.stdout.on('data',chunk=>{
  if(!pending)return close('invalid-reply');
  buffer=Buffer.concat([buffer,chunk]);
  if(buffer.length>limit)return close('oversized-reply');
  const eol=buffer.indexOf(10);
  if(eol<0)return;
  if(eol!==buffer.length-1)return close('invalid-reply');
  let parsed;
  try{parsed=decode(new TextDecoder('utf8',{fatal:true}).decode(buffer),pending.req)}catch{return close('invalid-reply')}
  buffer=Buffer.alloc(0);clearTimeout(pending.timer);
  const reply=pending.resolve;pending=null;reply(parsed);
 });
 return {identity:{kind:'stdio-'+kind,sha256},close,decide(req){
  return new Promise((resolve,reject)=>{
   if(stopped||pending)return reject(Error('adapter-closed'));
   pending={req,resolve,reject,timer:setTimeout(()=>close('timeout'),timeout)};
   const write=()=>{if(!stopped)child.stdin.write(JSON.stringify(req)+'\n')};
   if(box)box.ready.then(write,()=>close('adapter-error'));else write();
  });
 }};
}

export function fingerprint({kind,target,image}){
 if(kind==='http'){
  if(image)throw Error('Isolation requires stdio.');
  localTarget(target);return {kind:'loopback-http',sha256:null};
 }
 if(!['js','python','mcp-js','mcp-python'].includes(kind)||typeof target!=='string')throw Error('Select one supported local adapter.');
 const file=realpathSync(target),stat=statSync(file),python=kind.endsWith('python');
 if(!stat.isFile()||stat.size>4*1024*1024||!(python?['.py']:['.js','.mjs','.cjs']).includes(extname(file).toLowerCase()))
  throw Error('Choose a local JS or Python file up to 4 MiB.');
 if(image&&(!/^sha256:[0-9a-f]{64}$/.test(image)||kind.startsWith('mcp-')))throw Error('Select a local image ID for direct stdio only.');
 return {kind:image?'isolated-'+kind:kind.startsWith('mcp-')?kind:'stdio-'+kind,sha256:createHash('sha256').update(readFileSync(file)).digest('hex')};
}
export function connect(options){
 const {kind,target,timeout=5000,python=process.platform==='win32'?'python':'python3',signal,image}=options;
 if(!Number.isInteger(timeout)||timeout<100||timeout>120000)throw Error('Use a 100–120000 ms timeout.');
 const identity=fingerprint(options);
 if(options.approved&&JSON.stringify(options.approved)!==JSON.stringify(identity))throw Error('Entry changed. Review and register it again.');
 const actors=new Map();
 function reset(reason){
  for(const {adapter,bridge} of actors.values()){adapter.close(reason);bridge?.close(reason)}
  actors.clear();
 }
 const abort=()=>reset('canceled');
 signal?.addEventListener('abort',abort,{once:true});
 const close=()=>{signal?.removeEventListener('abort',abort);reset()};
 async function decide(t,consume){
  if(signal?.aborted)throw Error('canceled');
  const key=t.episodeId+'/'+t.actor.id;
  if(!actors.has(key)){
   if(fingerprint(options).sha256!==identity.sha256)throw Error('revision-changed');
   const mcp=kind.startsWith('mcp-');
   const adapter=kind==='http'?httpTransport(target,timeout):spawnTransport(kind.replace('mcp-',''),target,timeout,python,image,identity.sha256);
   actors.set(key,{adapter});
   if(mcp)actors.get(key).bridge=client({bound:true,timeout});
  }
  const {adapter,bridge}=actors.get(key);
  let deadline;
  try{
   const reply=async()=>{
    const p=validateProposal(await adapter.decide(t));
    if(signal?.aborted)throw Error('canceled');
    if(!bridge)return p;
    const receipt=await bridge.invoke(t,p,consume);
    options.receipt?.({requestId:t.requestId,...receipt});
   };
   return await Promise.race([reply(),new Promise((_,reject)=>{deadline=setTimeout(()=>{reject(Error('timeout'));reset('timeout')},timeout)})]);
  }finally{clearTimeout(deadline)}
 }
 return {identity,close,decide,reset};
}
export function channelSpec(spec){
 if(typeof spec==='object'&&spec)return spec;
 if(typeof spec==='string'&&spec.startsWith('http://'))return {kind:'http',target:spec};
 const m=/^(js|python|mcp-js|mcp-python):(.+)$/.exec(spec);
 if(!m)throw Error('Select all three channel adapters.');
 return {kind:m[1],target:m[2]};
}
export function connectTeam({channels,...opts}){
 const active=new Map();
 const close=()=>{for(const a of active.values())a.close()};
 try{
  for(const name of ['chat','email','voice'])active.set(name,connect({...opts,...channelSpec(channels[name])}));
  return {identity:{kind:'team',channels:Object.fromEntries([...active].map(([name,a])=>[name,a.identity]))},
   decide:(task,consume)=>active.get(task.actor.channel).decide(task,consume),
   reset:()=>active.forEach(a=>a.reset()),close};
 }catch(error){close();throw error}
}

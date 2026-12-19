import http from 'node:http';
import {randomBytes,randomUUID} from 'node:crypto';
import {spawn} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {once} from 'node:events';
import {root,data,registry,resolveSelection,list,put,get,drop} from '../runner/registry.mjs';
import {execute,checkConnection} from '../runner/cli.mjs';
import {expand,keys,reference} from '../runner/suites.mjs';
import {validateEvidence} from '../runner/evidence.mjs';
import {protocol} from '../runner/catalog.mjs';

export async function start(){
 const secret=randomBytes(32).toString('hex'),nonce=randomBytes(24).toString('base64');
 const html=readFileSync(join(root,'index.html'),'utf8').replace("connect-src 'none'","connect-src 'self'")
  .replace('const boot=null;',`const boot='${secret}';`).replace('<script>',`<script nonce="${nonce}">`);
 if(!html.includes("const boot='"))throw Error('Rebuild the viewer with node tools/build.mjs.');
 let origin,host,job=null,controller,active,stopping=false;
 const server=http.createServer({maxHeaderSize:8192,requestTimeout:10000,headersTimeout:5000},handle);
 server.keepAliveTimeout=1500;
 server.on('connection',socket=>socket.setTimeout(15000,()=>socket.destroy()));
 server.listen(0,'127.0.0.1');await once(server,'listening');
 host='127.0.0.1:'+server.address().port;origin='http://'+host;
 function shutdown(){
  if(stopping)return;
  stopping=true;controller?.abort();server.close();server.closeAllConnections();
 }
 async function history(){
  const rows=[];
  for(const id of list('history')){
   try{
    const r=await validateEvidence(get('history',id));
    if(r.runId!==id)throw Error();
    const {runId,createdAt,summary,adapter,partial,digest}=r;
    rows.push({runId,createdAt,summary,adapter,partial,digest,suiteHash:r.suiteHash,name:r.definition.name,baseline:r.comparison?.baselineId});
   }catch{rows.push({runId:id,invalid:true})}
  }
  return rows.sort((a,b)=>(b.createdAt??'').localeCompare(a.createdAt??''));
 }
 function begin(body){
  keys(body,['action','ids','definition','baseline','partial','ack','timeout']);
  if(job?.busy||stopping)throw Error('A check is already active.');
  if(body.ack!==true||typeof body.partial!=='boolean'||(body.partial&&!body.baseline))throw Error('Confirm test-only execution.');
  const chosen=resolveSelection(body.ids);
  expand(body.definition);
  const before=body.baseline?get('history',body.baseline):undefined;
  if(before&&before.runId!==body.baseline)throw Error('Invalid baseline.');
  controller=new AbortController();
  job={id:randomUUID(),kind:body.action,busy:true,start:Date.now(),done:0,total:0,pass:0,fail:0,incomplete:0};
  const options={...chosen,signal:controller.signal,definition:body.definition,timeout:body.timeout,partial:body.partial,progress:p=>Object.assign(job,p)};
  const check=body.action==='check';
  active=(async()=>{
   try{
    if(check)job.checks=await checkConnection(options);
    else{
     const report=await execute(options,before);
     await validateEvidence(report);put('history',report.runId,report);job.runId=report.runId;
    }
    job.canceled=controller.signal.aborted;
   }catch(e){job.error=e.code||e instanceof SyntaxError?'Check adapter and local storage.':e.message}
   finally{job.busy=false;job.end=Date.now()}
  })();
  return job;
 }
 async function api(b){
  switch(b.action){
   case 'init':{
    const profiles=[];
    for(const id of list('profiles')){
     try{const def=get('profiles',id);expand(def);profiles.push({id,def})}catch{}
    }
    return {registry:registry(),profiles,job,protocol,data};
   }
   case 'history':return history();
   case 'read':{
    const r=await validateEvidence(get('history',b.id));
    if(r.runId!==b.id)throw Error('The evidence does not match its record ID.');
    return r;
   }
   case 'delete':case 'clear':
    if(job?.busy)throw Error('Cancel the active run first.');
    for(const id of b.action==='clear'?list('history'):[b.id])drop('history',id);
    job=null;return {};
   case 'profile':{
    const d=b.definition;expand(d);
    if(d.name===reference.name)throw Error('Name your copy.');
    const id=list('profiles').find(i=>get('profiles',i).name===d.name)??randomUUID();
    put('profiles',id,d,true);return {id};
   }
   case 'check':case 'run':return begin(b);
   case 'status':return job;
   case 'cancel':if(job?.busy&&b.id===job.id)controller.abort();return job;
   case 'shutdown':setTimeout(shutdown,100);return {};
   default:throw Error('Unknown action.');
  }
 }
 async function handle(req,res){
  const h=req.headers;
  res.setHeader('Cache-Control','no-store');res.setHeader('X-Content-Type-Options','nosniff');
  res.setHeader('Referrer-Policy','no-referrer');res.setHeader('Cross-Origin-Resource-Policy','same-origin');
  res.setHeader('Content-Security-Policy',`default-src 'none'; script-src 'nonce-${nonce}'; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'`);
  const end=(status,body='',type='application/json')=>res.writeHead(status,{'Content-Type':type+'; charset=utf-8'}).end(body);
  if(h.host!==host||req.socket.remoteAddress!=='127.0.0.1'||(h.origin&&h.origin!==origin)||!['same-origin','none',undefined].includes(h['sec-fetch-site']))return end(403);
  if(req.method==='GET'&&req.url==='/')return end(200,html,'text/html');
  if(req.method==='GET'&&req.url==='/favicon.ico')return end(204);
  if(req.method!=='POST'||req.url!=='/api'||h.origin!==origin||h['x-session']!==secret||h['content-type']!=='application/json')return end(403);
  try{
   if(Number(h['content-length'])>65536)return end(413);
   let len=0;const chunks=[];
   for await(const chunk of req){len+=chunk.length;if(len>65536)return end(413);chunks.push(chunk)}
   const body=JSON.parse(new TextDecoder('utf8',{fatal:true}).decode(Buffer.concat(chunks)));
   end(200,JSON.stringify(await api(body)));
  }catch(e){end(400,JSON.stringify({error:e.code||e instanceof SyntaxError||e instanceof TypeError?'Invalid request or local record.':e.message}))}
 }
 return {server,origin,shutdown,finished:()=>active};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 if(Number(process.versions.node.split('.')[0])<20){console.error('Install Node.js 20 or newer.');process.exit(2)}
 try{
  const {origin,shutdown}=await start();
  console.log('Splitsecond · open '+origin+'/  ·  Stop in the dashboard or press Ctrl+C');
  process.once('SIGINT',shutdown);process.once('SIGTERM',shutdown);
  if(!process.argv.includes('--no-open')){
   const win=process.platform==='win32';
   const cmd=win?join(process.env.SystemRoot,'System32','rundll32.exe'):process.platform==='darwin'?'open':'xdg-open';
   const child=spawn(cmd,win?['url.dll,FileProtocolHandler',origin+'/']:[origin+'/'],{detached:true,windowsHide:true,stdio:'ignore'});
   child.on('error',()=>console.error('Open the printed address.'));child.unref();
  }
 }catch{console.error('Startup failed. Check the viewer, private folder and loopback access.');process.exitCode=2}
}

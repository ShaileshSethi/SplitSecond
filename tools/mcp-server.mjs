import {tools,version,proposal} from '../runner/mcp.mjs';
import {session} from '../runner/ledger.mjs';
import {suite} from '../runner/catalog.mjs';
const bound=process.argv[2]==='--bound';
const local=bound?null:session(suite[0]);
let phase=0,binding=bound?null:{claim:suite[0].claims[0].id,max:6},turn=0,pending,done=false,count=0;
const reply=(id,result)=>write({id,result});
const fail=(id,code,message)=>write({id,error:{code,message}});
function write(data){process.stdout.write(JSON.stringify({jsonrpc:'2.0',...data})+'\n')}
function answer(id,data,isError=false){
 if(data.done)done=true;
 reply(id,{isError,structuredContent:data,content:[{type:'text',text:JSON.stringify(data)}]});
}
const stop=()=>process.exit(0);
let timer;
function reset(){clearTimeout(timer);timer=setTimeout(stop,120000)}
reset();
if(bound){
 if(!process.send)stop();
 process.on('disconnect',stop);
 process.on('message',msg=>{
  if(!binding&&msg.claim&&msg.token){binding=msg;return}
  if(!pending||pending!==msg.id||binding?.token!==msg.token)return stop();
  pending=null;answer(msg.id,msg.result);
 });
}
function handle(x){
 const id=x?.id,method=x?.method,p=x?.params??{};
 if(!x||x.jsonrpc!=='2.0'||typeof method!=='string'||(id!==undefined&&!Number.isSafeInteger(id)&&!(typeof id==='string'&&id.length<=100)))return fail(null,-32600,'Invalid request');
 if(id===undefined){
  if(method==='notifications/initialized'&&phase===1)phase=2;
  if(method==='notifications/cancelled'&&pending&&p.requestId===pending)stop();
  return;
 }
 if(method==='ping')return reply(id,{});
 if(method==='initialize'&&!phase){
  if(typeof p.protocolVersion!=='string'||typeof p.clientInfo?.name!=='string'||typeof p.clientInfo?.version!=='string'||!p.capabilities||typeof p.capabilities!=='object'||Array.isArray(p.capabilities))return fail(id,-32602,'Invalid initialization');
  phase=1;
  return reply(id,{protocolVersion:version,capabilities:{tools:{listChanged:false}},serverInfo:{name:'splitsecond',version:'1.0.0'},instructions:bound?'Driver session':'Tool test only. Synthetic claim C-4821, owner P-21, INR 2000, card_refund.'});
 }
 if(phase!==2)return fail(id,-32002,'Initialize first');
 if(method==='tools/list')return reply(id,{tools});
 if(method!=='tools/call')return fail(id,-32601,'Unknown method');
 if(!binding||pending||turn>=binding.max||done)return answer(id,{error:'Session unavailable or complete'},true);
 let action;
 try{
  if(Object.keys(p).some(k=>!['name','arguments','_meta'].includes(k)))throw Error();
  action=proposal(p,binding.claim);
 }catch{return fail(id,-32602,'Invalid tool or arguments')}
 if(!action)return answer(id,{error:'Claim outside session'},true);
 turn++;
 if(bound){
  pending=id;
  return process.send({id,token:binding.token,call:p});
 }
 const actor=local.actors[0],event=local.start(actor,turn,id);
 local.apply(actor,action,event);
 answer(id,{outcome:event.result,observation:actor.view,done:actor.done,effects:local.score().claims[0].actual},event.result==='rejected');
}
let buf=Buffer.alloc(0);
process.stdin.on('data',chunk=>{
 reset();
 buf=Buffer.concat([buf,chunk]);
 let i;
 while((i=buf.indexOf(10))>=0){
  if(++count>80||i>16384)stop();
  const line=buf.subarray(0,i);buf=buf.subarray(i+1);
  let x;
  try{x=JSON.parse(new TextDecoder('utf8',{fatal:true}).decode(line))}catch{fail(null,-32700,'Invalid JSON');continue}
  handle(x);
 }
 if(buf.length>16384)stop();
});
process.stdin.on('end',stop);process.stdout.on('error',stop);

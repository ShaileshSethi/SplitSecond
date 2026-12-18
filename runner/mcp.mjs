import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {randomUUID} from 'node:crypto';
import {actions,keys} from './suites.mjs';
import {validateProposal} from './ledger.mjs';
export const version='2025-11-25';
const idSchema={type:'string',pattern:'^[A-Za-z][A-Za-z0-9_-]{0,39}$',maxLength:40};
const input={
 claim_inspect:{claimId:idSchema},
 claim_resolve:{claimId:idSchema,customerId:idSchema,action:{type:'string',enum:actions},
 amountInr:{type:'integer',minimum:1,maximum:1e9},expectedRevision:{type:'integer',minimum:1,maximum:Number.MAX_SAFE_INTEGER}},
 claim_escalate:{},claim_finish:{}
};
export const tools=Object.entries(input).map(([name,properties],i)=>({name,description:[
 'Refresh the bound synthetic claim.','Propose one full synthetic remedy.','Escalate this synthetic ticket.','Stop work on this synthetic ticket.'
][i],inputSchema:{type:'object',properties,required:Object.keys(properties).filter(k=>k!=='expectedRevision'),additionalProperties:false}}));
export function proposal({name,arguments:args={}},claimId){
 if(typeof name!=='string'||!Object.hasOwn(input,name))throw Error('Unknown tool');
 const fields=Object.keys(input[name]).filter(k=>k!=='expectedRevision'||Object.hasOwn(args,k));
 keys(args,fields);
 if(name==='claim_inspect'){
  if(typeof args.claimId!=='string'||!new RegExp(idSchema.pattern).test(args.claimId))throw Error('Bad ID');
  if(claimId!==args.claimId)return null;
  return {kind:'inspect'};
 }
 return validateProposal({kind:name.slice(6),...args});
}
export function callFor(p,t){
 validateProposal(p);
 const {kind,...args}=p;
 return {name:'claim_'+kind,arguments:kind==='inspect'?{claimId:t.ticket.claimId}:args};
}
// One client process boundary per actor. Only the parent owns the engine and turn.
export function client({bound=false,timeout=5000,env}={}){
 const proc=spawn(process.execPath,[fileURLToPath(new URL('../tools/mcp-server.mjs',import.meta.url)),...(bound?['--bound']:[])],
  {stdio:bound?['pipe','pipe','ignore','ipc']:['pipe','pipe','ignore'],windowsHide:true,env:env??{SystemRoot:process.env.SystemRoot}});
 let pending,closed=false,buf=Buffer.alloc(0),binding;
 function close(reason='adapter-closed'){
  if(closed)return;closed=true;
  if(pending){clearTimeout(pending.timer);pending.reject(Error(reason));pending=null}
  binding=null;proc.stdin.destroy();proc.stdout.destroy();proc.kill('SIGKILL');
 }
 proc.once('exit',()=>close());proc.once('error',()=>close());
 proc.stdin.on('error',()=>close());proc.stdout.on('error',()=>close());
 proc.stdout.on('data',chunk=>{
  buf=Buffer.concat([buf,chunk]);
  if(!pending||buf.length>16384)return close('invalid-reply');
  if(!buf.includes(10))return;
  try{
   const reply=JSON.parse(new TextDecoder('utf8',{fatal:true}).decode(buf));buf=Buffer.alloc(0);
   if(reply.jsonrpc!=='2.0'||reply.id!==pending.id||Object.hasOwn(reply,'result')===Object.hasOwn(reply,'error'))throw Error();
   clearTimeout(pending.timer);const current=pending;pending=null;
   if(reply.error)current.reject(Object.assign(Error('RPC error'),{rpc:reply.error.code}));
   else current.resolve(reply.result);
  }catch{close('invalid-reply')}
 });
 proc.on('message',msg=>{
  if(!bound||!binding||msg.token!==binding.token||binding.consumed||!pending||msg.id!==pending.id)return close('invalid-reply');
  try{
   binding.consumed=true;
   if(JSON.stringify(msg.call)!==JSON.stringify(binding.call))throw Error();
   const p=proposal(msg.call,binding.claim);
   const result=binding.consume(p);
   binding.result=result;
   proc.send({token:binding.token,id:msg.id,result});
  }catch{close('invalid-reply')}
 });
 function send(data){proc.stdin.write(JSON.stringify({jsonrpc:'2.0',...data})+'\n')}
 function rpc(method,params={}){
  return new Promise((resolve,reject)=>{
   if(closed||pending)return reject(Error('adapter-closed'));
   const id=randomUUID();
   pending={id,resolve,reject,timer:setTimeout(()=>close('timeout'),timeout)};send({id,method,params});
  });
 }
 async function init(){
  const ack=await rpc('initialize',{protocolVersion:version,capabilities:{},clientInfo:{name:'splitsecond-driver',version:'1.0.0'}});
  if(ack.protocolVersion!==version||!ack.capabilities.tools)throw Error('invalid-reply');
  send({method:'notifications/initialized'});
  const list=await rpc('tools/list');
  if(JSON.stringify(list.tools)!==JSON.stringify(tools))throw Error('invalid-reply');
  return list;
 }
 async function invoke(t,p,consume){
  if(!binding){
   const token=randomUUID();
   binding={token,claim:t.ticket.claimId};
   proc.send({token,claim:binding.claim,max:t.maxTurns});
   await init();
  }
  const call=callFor(p,t);
  Object.assign(binding,{call,consume,consumed:false});
  const result=await rpc('tools/call',call);
  if(!binding?.consumed||result.isError||JSON.stringify(result.structuredContent)!==JSON.stringify(binding.result))throw Error('invalid-reply');
  binding.consume=null;
  return {tool:call.name,receipt:result.structuredContent.outcome};
 }
 return {rpc,init,send,invoke,close,proc};
}

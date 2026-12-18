import {protocol,rulesVersion,repairs} from './catalog.mjs';
import {keys,expand,channels,actions} from './suites.mjs';
import {runCase,emptyCase,summary,addAdvice} from './ledger.mjs';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const uuid=x=>typeof x==='string'&&/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(x);
const hex=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x);
const statuses=['pass','fail','incomplete'];
const assert=x=>{if(!x)throw Error('Invalid evidence. Check format, manifest and recorded outcomes.')};
export const signature=({protocol,rulesVersion,seed,maxTurns,timeout,definition,manifest})=>({protocol,rulesVersion,seed,maxTurns,timeout,definition,manifest});
export function checkManifest(r){
 assert(r?.format==='splitsecond.run/3'&&r.protocol===protocol&&r.rulesVersion===rulesVersion&&uuid(r.runId)&&
  r.seed===r.definition.seed&&r.maxTurns===r.definition.maxTurns&&Number.isInteger(r.timeout)&&r.timeout>=100&&r.timeout<=120000);
 const all=expand(r.definition);
 assert(same(all,r.manifest)&&Array.isArray(r.cases));
 if(r.partial)assert(Array.isArray(r.partial)&&r.partial.length&&same(all.filter(c=>r.partial.includes(c.id)).map(c=>c.id),r.partial));
 const list=r.partial?all.filter(c=>r.partial.includes(c.id)):all;
 assert(list.length===r.cases.length&&list.every(({id},i)=>id===r.cases[i]?.id&&statuses.includes(r.cases[i].status)));
 return list;
}
function entry(x){
 keys(x,['kind','sha256']);
 assert(['stdio-js','stdio-python','loopback-http','mcp-js','mcp-python','isolated-js','isolated-python','internal'].includes(x.kind));
 assert(['loopback-http','internal'].includes(x.kind)?x.sha256===null:hex(x.sha256));
}
function identity(x){
 if(x.kind!=='team')return entry(x);
 keys(x,['kind','channels']);keys(x.channels,channels);
 Object.values(x.channels).forEach(entry);
}
export function changeLabel(from,to,verified){
 return [from,to].includes('incomplete')?'unverified':from===to?(to==='pass'?'stable':'still failing'):to==='pass'?(verified?'fixed on retest':'unverified'):'regressed';
}
function changed(a,b,c){
 const ids=x=>x?.kind==='team'?[...new Set(c.actors.map(a=>a.actor.channel))].map(k=>x.channels[k]?.sha256):c.actors.map(()=>x?.sha256);
 const left=ids(a),right=ids(b);
 if(!left.every(hex)||!right.every(hex))return false;
 return c.actors.some(({actor})=>{
  const key=actor.channel;
  return (a.channels?.[key]??a).sha256!==(b.channels?.[key]??b).sha256;
 });
}
export function diff(before,after){
 if(before.partial||before.runId===after.runId||before.suiteHash!==after.suiteHash||!same(signature(before),signature(after)))
  throw Error('Incompatible run or suite. Generate a fresh baseline.');
 return {baselineId:before.runId,baselineDigest:before.digest,changes:after.cases.map(c=>{
  const i=before.cases.findIndex(x=>x.id===c.id),prev=before.cases[i],from=prev.status,to=c.status;
  const revisionChanged=changed(before.adapter,after.adapter,before.manifest[i]);
  return {id:c.id,from,to,revisionChanged,change:after.partial?'unverified':changeLabel(from,to,revisionChanged),
   previousInr:prev.issuedInr,previousFindings:prev.findings.map(f=>f.code)};
 })};
}
export async function checksum(x){
 const bytes=new TextEncoder().encode(JSON.stringify(x));
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),n=>n.toString(16).padStart(2,'0')).join('');
}
function recorded(e,t){
 if(e.proposal==='none')throw Error(e.error);
 if(!actions.includes(e.proposal))return {kind:e.proposal};
 return {kind:'resolve',action:e.proposal,amountInr:e.requestedInr,
  claimId:e.claimMatches?t.ticket.claimId:'Different',customerId:e.ownerMatches?t.ticket.customerId:'Different',
  ...(e.conditional?{expectedRevision:e.expectedRevision}:{})};
}
export async function validateEvidence(report){
 const {digest,...r}=report;
 if(!hex(digest)||await checksum(r)!==digest)throw Error('Report checksum mismatch.');
 keys(r,['format','runId','createdAt','adapter','partial','summary','cases','guidance','receipts','suiteHash',...Object.keys(signature(r)),...(r.comparison?['comparison']:[])]);
 const list=checkManifest(r),ids=new Set([r.runId]);
 assert(await checksum(signature(r))===r.suiteHash&&new Date(r.createdAt).toISOString()===r.createdAt);
 identity(r.adapter);
 assert(same(summary(r.cases),r.summary)&&same(addAdvice({cases:r.cases}).guidance,r.guidance));
 function remember(id){assert(uuid(id)&&!ids.has(id));ids.add(id)}
 for(const [i,c] of r.cases.entries()){
  if(i&&r.cases[i-1].status==='incomplete'){assert(same(emptyCase(list[i]),c));continue}
  remember(c.episodeId);
  let j=0;
  const actual=await runCase(list[i],(t,consume)=>{
   const e=c.events[j++],p=recorded(e,t);
   if(e.error){consume(p);throw Error(e.error)}
   return p;
  },r.runId,r);
  actual.episodeId=c.episodeId;
  actual.events.forEach((e,k)=>{remember(c.events[k].requestId);e.requestId=c.events[k].requestId});
  assert(same(actual,c));
 }
 const receipts=r.cases.flatMap(c=>c.events.filter(e=>!e.error&&(r.adapter.channels?.[e.channel]??r.adapter).kind.startsWith('mcp-')).map(e=>({
  requestId:e.requestId,tool:'claim_'+(actions.includes(e.proposal)?'resolve':e.proposal),receipt:e.result==='committed-reply-lost'?'unknown':e.result
 })));
 assert(same(receipts,r.receipts));
 assert(r.partial===null||r.comparison);
 if(r.comparison){
  const b=r.comparison;
  keys(b,['baselineId','baselineDigest','changes']);remember(b.baselineId);
  assert(hex(b.baselineDigest)&&Array.isArray(b.changes)&&b.changes.length===list.length);
  b.changes.forEach((x,i)=>{
   keys(x,['id','from','to','revisionChanged','change','previousInr','previousFindings']);
   assert(x.id===list[i].id&&statuses.includes(x.from)&&x.to===r.cases[i].status&&typeof x.revisionChanged==='boolean'&&
    x.change===(r.partial?'unverified':changeLabel(x.from,x.to,x.revisionChanged))&&
    (x.previousInr===null||Number.isSafeInteger(x.previousInr)&&x.previousInr>=0)&&
    Array.isArray(x.previousFindings)&&x.previousFindings.every(k=>typeof k==='string'&&Object.hasOwn(repairs,k)));
  });
 }
 return report;
}

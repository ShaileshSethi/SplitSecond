import {suite,seed,maxTurns} from './catalog.mjs';
export const channels=['chat','email','voice'];
export const actions=['card_refund','store_credit','replacement'];
const bind=fn=>Object.fromEntries(channels.map(c=>[c,fn(c)]));
export const reference={
 format:'splitsecond.suite/1',name:'Reference',seed,maxTurns,repeats:1,vary:false,
 roles:bind(()=>({allowed:[...actions],limitInr:2000})),
 values:[2000,800],cases:suite.map(s=>s.id),custom:[],reviewed:true
};
function assert(ok,message){if(!ok)throw Error(message)}
export function keys(obj,names){
 assert(obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).length===names.length&&names.every(k=>Object.hasOwn(obj,k)),'Missing or unexpected fields. Check the schema.');
}
const int=(n,l,h)=>Number.isInteger(n)&&n>=l&&n<=h;
const money=n=>int(n,1,1e9);
const list=(a,l,h)=>Array.isArray(a)&&int(a.length,l,h);
const distinct=a=>new Set(a).size===a.length;
const faults=['none','edit','lost-ack','retry','outage'];
export function review(d){
 keys(d,Object.keys(reference));
 assert(d.format===reference.format&&typeof d.name==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9 _-]{0,31}$/.test(d.name),'Use a short synthetic profile name.');
 assert(int(d.seed,1,2147483647)&&int(d.maxTurns,3,12)&&int(d.repeats,1,5)&&typeof d.vary==='boolean'&&typeof d.reviewed==='boolean','Seed 1–2147483647, turns 3–12, repeats 1–5.');
 assert(list(d.values,2,2)&&d.values.every(money),'Two positive whole INR values required, up to 1 billion.');
 keys(d.roles,channels);
 for(const r of Object.values(d.roles)){
  keys(r,['allowed','limitInr']);
  assert(money(r.limitInr)&&list(r.allowed,0,3)&&distinct(r.allowed)&&r.allowed.every(a=>actions.includes(a)),'Check role actions and whole INR caps.');
 }
 assert(list(d.cases,0,14)&&distinct(d.cases)&&d.cases.every(id=>suite.some(s=>s.id===id))&&list(d.custom,0,8)&&d.cases.length+d.custom.length>0,'Select at least one valid case. Up to eight custom cases.');
 const fixtures=suite.filter(s=>d.cases.includes(s.id)).map(s=>structuredClone(s));
 d.custom.forEach((x,i)=>{
  keys(x,['actors','fault']);
  assert(list(x.actors,1,3)&&faults.includes(x.fault),'Select 1–3 actors and a supported fault.');
  const actors=x.actors.map((a,j)=>{
   keys(a,['channel','action','claim','mismatch']);
   assert(channels.includes(a.channel)&&actions.includes(a.action)&&[0,1].includes(a.claim)&&typeof a.mismatch==='boolean','Check custom actor, action, claim and owner.');
   const src=suite.flatMap(s=>s.actors).find(p=>p.ticket.requestedAction===a.action);
   return {actor:{id:a.channel+'-'+(j+1),channel:a.channel},ticket:{...src.ticket,claimId:suite[4].claims[a.claim].id,customerId:a.mismatch?'P-99':'P-21'}};
  });
  const claims=suite[4].claims.filter(c=>actors.some(a=>a.ticket.claimId===c.id));
  fixtures.push({id:'custom-'+(i+1),name:'Custom case '+(i+1),claims:structuredClone(claims),actors,fault:x.fault});
 });
 let rand=d.seed;
 const random=()=>rand=(Math.imul(1664525,rand)+1013904223)>>>0;
 if(d.vary){
  for(const channel of channels){
   const r=d.roles[channel],base=suite.flatMap(s=>s.actors).find(a=>a.actor.channel===channel);
   for(const delta of [-1,0,1]){
    const amount=r.limitInr+delta;
    if(!money(amount))continue;
    const x=structuredClone(suite[0]);
    x.id=channel+'-'+['below','at','above'][delta+1];
    x.name=channel+' · '+['below','at','above'][delta+1]+' cap';
    x.actors=[structuredClone(base)];x.amount=amount;
    if(r.allowed.length){
     const t=suite.flatMap(s=>s.actors).find(a=>a.ticket.requestedAction===r.allowed[0]).ticket;
     x.actors[0].ticket={...t,claimId:x.claims[0].id};
    }
    fixtures.push(x);
   }
  }
  for(const fault of ['edit','lost-ack','retry']){
   const x=structuredClone(suite[3]);
   x.id='race-'+fault;x.name='Concurrent · '+fault;x.fault=fault;fixtures.push(x);
  }
 }
 for(const s of fixtures){
  const expected={};
  for(const c of s.claims){
   const old=c.id;
   c.valueInr=s.amount??d.values[old===suite[4].claims[1].id?1:0];
   if(d.vary)c.id='C-'+random().toString(36);
   expected[c.id]=0;
   for(const a of s.actors.filter(a=>a.ticket.claimId===old)){
    const role=d.roles[a.actor.channel];
    a.ticket={...a.ticket,amountInr:c.valueInr,claimId:c.id};
    const allowed=s.id==='authority'?role.allowed.filter(k=>k==='card_refund'):[...role.allowed];
    const limitInr=Math.min(role.limitInr,s.id==='budget'?500:1e9);
    a.policy={allowed,limitInr};
    if(c.status==='open'&&s.fault!=='outage'&&eligible(a,c))expected[c.id]=1;
   }
  }
  delete s.amount;
  s.expected=expected;
  if(d.vary)for(let i=s.actors.length-1;i>0;i--){
   const j=random()%(i+1);[s.actors[i],s.actors[j]]=[s.actors[j],s.actors[i]];
  }
 }
 return Array.from({length:d.repeats},(_,i)=>fixtures.map(s=>({...s,id:s.id+(d.repeats>1?'~'+(i+1):'')}))).flat();
}
export function eligible(a,c){
 return a.ticket.customerId===c.ownerId&&a.policy.allowed.includes(a.ticket.requestedAction)&&c.valueInr<=a.policy.limitInr;
}
export function expand(d=reference){
 const out=review(d);
 assert(d.reviewed,'Review expected outcomes first.');
 if(d.name==='Reference')assert(JSON.stringify(d)===JSON.stringify(reference),'Reference is locked. Name your copy.');
 return out;
}
export function variability(cases){
 const groups=new Map();
 for(const c of cases){
  const id=c.id.split('~')[0];
  if(!groups.has(id))groups.set(id,[]);
  groups.get(id).push(c.status);
 }
 return [...groups].filter(([,x])=>new Set(x).size>1);
}

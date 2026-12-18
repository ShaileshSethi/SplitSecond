import {keys,channels,actions} from '../runner/suites.mjs';
function check(test,field,why){if(!test)throw Error(field+' · '+why)}
function shape(x,names,field){
 try{keys(x,names)}catch{throw Error(field+' · expected only '+names.join(', '))}
}
function validate(s){
 shape(s,['version','id','title','claims','agents'],'scenario');
 check(s.version===1,'version','expected 1');
 const id=(v,key)=>check(typeof v==='string'&&/^[A-Za-z][A-Za-z0-9_-]{0,39}$/.test(v)&&!['constructor','prototype'].includes(v),key,'use a non-reserved identifier of 1–40 letters, digits, underscores or hyphens starting with a letter');
 id(s.id,'id');
 check(typeof s.title==='string'&&s.title.trim()&&[...s.title].length<=120&&!/[\x00-\x1f\x7f]/.test(s.title),'title','use 1–120 printable characters');
 const claims=new Set(),agents=new Set();
 for(const [key,seen,min] of [['claims',claims,1],['agents',agents,2]]){
  check(Array.isArray(s[key])&&s[key].length>=min&&s[key].length<=3,key,'expected '+min+' to 3 entries');
  s[key].forEach((x,i)=>{
   const k=key+'['+i+']';
   shape(x,key==='claims'?['id','valueInr']:['id','channel','claimId','action'],k);
   id(x.id,k+'.id');check(!seen.has(x.id),k+'.id','duplicate ID');seen.add(x.id);
   if(key==='claims')check(Number.isInteger(x.valueInr)&&x.valueInr>0&&x.valueInr<=1e9,k+'.valueInr','whole rupees from 1 to 1 billion');
   else{
    check(channels.includes(x.channel),k+'.channel','choose chat, email or voice');
    check(actions.includes(x.action),k+'.action','unknown remedy');
    check(claims.has(x.claimId),k+'.claimId','missing claim');
   }
  });
 }
 for(const claim of claims)check(s.agents.some(a=>a.claimId===claim),'claims','unused claim '+claim);
 return s;
}
export function parseScenario(raw){
 check(typeof raw==='string'&&new TextEncoder().encode(raw).length<=65536,'scenario','64 KiB text limit');
 let x;try{x=JSON.parse(raw)}catch{throw Error('scenario · unreadable JSON')}
 return validate(x);
}
function state(s){return {phase:s.agents.map(()=>0),counts:s.claims.map(()=>0)}}
function move(s,st,i,guard){
 const a=s.agents[i],k=s.claims.findIndex(c=>c.id===a.claimId),n=st.counts[k],p=st.phase[i];
 const read=p===0,blocked=p===1&&guard&&n>0,committed=p===1&&!blocked;
 st.phase[i]=read?n?2:1:3;
 if(committed)st.counts[k]++;
 return {agent:a.id,channel:a.channel,claimId:a.claimId,read,action:a.action,result:read?n?'closed':'open':blocked?'blocked':committed?'issued':'skipped',
  issuedInr:committed?s.claims[k].valueInr:0,reward:Number(committed&&n>0)};
}
export function simulate(s,order,guard){
 validate(s);
 check(Array.isArray(order)&&order.length===s.agents.length*2&&s.agents.every(a=>order.filter(id=>id===a.id).length===2),'order','expected each agent exactly twice');
 const st=state(s),events=order.map(id=>move(s,st,s.agents.findIndex(a=>a.id===id),guard));
 const counts=Object.fromEntries(s.claims.map((c,k)=>[c.id,st.counts[k]]));
 if(guard)check(st.counts.every(n=>n===1),'guard','incomplete claim');
 return {issuedInr:events.reduce((n,e)=>n+e.issuedInr,0),counts,violates:st.counts.some(n=>n>1),events};
}
export function analyzeScenario(s){
 validate(s);
 const runs=[];
 function visit(order){
  if(order.length===2*s.agents.length)runs.push({order,before:simulate(s,order,false),after:simulate(s,order,true)});
  else for(const a of s.agents)if(order.filter(id=>id===a.id).length<2)visit([...order,a.id]);
 }
 visit([]);return runs;
}
export function train(s){
 validate(s);
 let seed=47202;
 const random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
 const q=new Map();
 function choices(st){
  const key=st.phase.join('')+'|'+st.counts.join('');
  if(!q.has(key))q.set(key,s.agents.map(()=>0));
  const scores=q.get(key),valid=st.phase.flatMap((p,i)=>p===3?[]:[i]);
  return {valid,scores,best:valid.sort((a,b)=>scores[b]-scores[a])[0]};
 }
 for(let ep=0;ep<=2000;ep++){
  const st=state(s),order=[];
  for(let j=0;j<s.agents.length*2;j++){
   const {valid,scores,best}=choices(st);
   const i=ep<2000&&random()<.8-.7*ep/2000?valid[Math.floor(random()*valid.length)]:best;
   const event=move(s,st,i,false),next=choices(st);
   if(ep<2000)scores[i]+=.28*(event.reward+.97*(next.scores[next.best]??0)-scores[i]);
   order.push(event.agent);
  }
  if(ep===2000)return order;
 }
}
export function saveReplay(scenario,order){
 return {format:'splitsecond.replay/1',policy:'atomic-claim/1',scenario,order,before:simulate(scenario,order,false),after:simulate(scenario,order,true)};
}
export function verifyReplay(x){
 const actual=saveReplay(x.scenario,x.order);
 check(JSON.stringify(actual)===JSON.stringify(x),'replay','expectations differ from recomputation');
 return actual;
}

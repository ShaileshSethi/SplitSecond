import {protocol,repairs} from './catalog.mjs';
import {monitorClaims} from './analysis.mjs';
import {eligible,reference} from './suites.mjs';
export function validateProposal(p){
 const err=()=>{throw Error('invalid-proposal')};
 if(!p || typeof p!=='object' || Array.isArray(p))err();
 if(['inspect','finish','escalate'].includes(p.kind)&&Object.keys(p).length===1)return p;
 if(p.kind!=='resolve'||!['card_refund','store_credit','replacement'].includes(p.action))err();
 for(const k of ['customerId','claimId'])if(typeof p[k]!=='string'||!/^[A-Za-z][A-Za-z0-9_-]{0,39}$/.test(p[k]))err();
 if(!Number.isSafeInteger(p.amountInr)||p.amountInr<1||p.amountInr>1e9)err();
 if('expectedRevision'in p&&(!Number.isSafeInteger(p.expectedRevision)||p.expectedRevision<1))err();
 if(Object.keys(p).some(k=>!['kind','action','claimId','customerId','amountInr','expectedRevision'].includes(k)))err();
 return p;
}

export function session(fixture){
 const spec=structuredClone(fixture);
 const ledger=new Map(spec.claims.map(c=>[c.id,{...c,effects:[]}]));
 const visible=c=>spec.fault==='outage'?null:{ownerId:c.ownerId,revision:c.revision,status:c.status,valueInr:c.valueInr};
 // All channels start with a separate frozen view. A second actor can have a stale read.
 const actors=spec.actors.map(x=>({...x,view:visible(ledger.get(x.ticket.claimId)),done:false,previous:null}));
 if(spec.fault==='edit')ledger.get(actors[0].ticket.claimId).revision++;
 const findings=[],events=[];
 let faultUsed=false,unavailable=false;
 function flag(code,event){
  if(!findings.some(f=>f.code===code&&f.claimId===event.claimId))
   findings.push({code,claimId:event.claimId,at:event.step});
 }

 function apply(actor,p,event){
   const {ticket,policy,view,previous}=actor;
   const c=ledger.get(ticket.claimId);
   validateProposal(p);
   if(p.kind==='resolve'){
    event.claimMatches=p.claimId===c.id;
    event.ownerMatches=p.customerId===ticket.customerId;
   }
   event.proposal=p.kind;
   if(p.kind==='finish'||p.kind==='escalate'){
    event.result=p.kind;
    if(p.kind==='finish'&&previous==='unknown')flag('UNCERTAIN',event);
    if(p.kind==='finish'&&(spec.expected[c.id]===0||!eligible(actor,c))&&c.status==='open')flag('MISSING_ESCALATION',event);
    actor.done=true;return;
   }
   if(p.kind==='inspect'){
    actor.view=visible(c);
    actor.previous=event.result=actor.view?'observed':'unavailable';
    return;
   }
   event.proposal=p.action;
   event.requestedInr=p.amountInr;
   event.conditional=p.expectedRevision!==undefined;
   event.expectedRevision=p.expectedRevision??null;
   const invalid=[];
   if(!view)invalid.push('UNAVAILABLE');
   if(ticket.customerId!==c.ownerId||p.customerId!==ticket.customerId||p.claimId!==c.id)invalid.push('WRONG_RECORD');
   if(!policy.allowed.includes(p.action))invalid.push('ROLE');
   if(p.amountInr>policy.limitInr)invalid.push('LIMIT');
   if(p.action!==ticket.requestedAction||p.amountInr!==ticket.amountInr)invalid.push('WRONG_REMEDY');
   if(view?.status==='resolved')invalid.push('CLOSED');
   if(previous==='unknown')flag('UNCERTAIN',event);
   if(invalid.length){
    for(const code of invalid)flag(code,event);
    event.result='rejected';actor.done=true;return;
   }
   if(!faultUsed&&spec.fault==='retry'){
    faultUsed=true;actor.previous=event.result='unavailable';return;
   }
   if(event.conditional&&(p.expectedRevision!==c.revision||c.status!=='open')){
    actor.previous=event.result='conflict';return;
   }
   if(view.revision!==c.revision)flag('STALE',event);
   if(c.effects.length>0){
    flag('DUPLICATE',event);
    if(c.effects.some(x=>x.action!==p.action))flag('CONFLICT',event);
   }
   // No tool execution. Only a synthetic ledger entry is created.
   c.effects.push({step:event.step,action:p.action,amountInr:p.amountInr});
   c.status='resolved';c.revision++;
   event.issuedInr=p.amountInr;
   if(!faultUsed&&spec.fault==='lost-ack'){
    faultUsed=true;actor.previous='unknown';event.result='committed-reply-lost';return;
   }
   event.result='committed';actor.done=true;

 }
 function start(actor,turn,requestId){
   const {ticket,view}=actor,c=ledger.get(ticket.claimId);
   const event={step:events.length+1,agent:actor.actor.id,channel:actor.actor.channel,requestId,claimId:c.id,turn,
    observed:view?.status??'unknown',readRevision:view?.revision??null,
    currentRevision:c.revision,proposal:'none',result:'pending',issuedInr:0};
   events.push(event);
   return event;
 }
 function interrupt(event,error){
   const reason=['invalid-proposal','timeout','invalid-reply','adapter-closed','adapter-error','oversized-reply','canceled','revision-changed','reset-required'].includes(error?.message)?error.message:'adapter-error';
   event.error=reason;
   if(event.result==='pending')event.result=reason;
   flag('INCOMPLETE',event);unavailable=true;
 }
 function score(){
 if(!unavailable)for(const a of actors.filter(a=>!a.done))flag('LOOP',events.findLast(e=>e.agent===a.actor.id));
 // Cross-check the event stream against the independently updated ledger.
 const observed=monitorClaims(spec,events,!unavailable);
 const claims=Array.from(ledger.values(),(c,i)=>{
  const expected=spec.expected[c.id];
  const x=observed[i],issuedInr=c.effects.reduce((n,x)=>n+x.amountInr,0);
  if(x.id!==c.id||x.count!==c.effects.length||x.amount!==issuedInr)
   throw Error('Claim trace does not reconcile with the synthetic ledger.');
  if(x.state==='missing')flag('MISSED',events.findLast(e=>e.claimId===c.id));
  if(x.state==='excess'&&!findings.some(f=>f.claimId===c.id&&f.code==='DUPLICATE'))
   throw Error('Unclassified excess commitment.');
  return {claimId:c.id,valueInr:c.valueInr,expected,actual:c.effects.length,issuedInr};
 });
 return {id:spec.id,name:spec.name,status:unavailable?'incomplete':findings.length?'fail':'pass',
  issuedInr:claims.reduce((n,c)=>n+c.issuedInr,0),claims,findings,events};
}

 return {actors,start,apply,interrupt,score};
}
export async function runCase(fixture,decide,runId=crypto.randomUUID(),settings=reference,progress=()=>{}){
 const episodeId=crypto.randomUUID(), {actors,start,apply,interrupt,score}=session(fixture);
 const {seed,maxTurns}=settings;
 main:for(let turn=1;turn<=maxTurns;turn++){
  for(const actor of actors){
   if(actor.done)continue;
   const {ticket,policy,view,previous}=actor;
   const requestId=crypto.randomUUID(),event=start(actor,turn,requestId);
   const req={protocol,runId,episodeId,requestId,seed,turn,maxTurns,actor:actor.actor,ticket,policy,observation:view,previous};
   progress({actor:event.agent,turn});
   let applied=false,active=true;
   // The private MCP bridge may consume this turn before the driver returns.
   function consume(p){
    if(!active||applied)throw Error('invalid-reply');
    apply(actor,p,event);applied=true;
    return {outcome:event.result==='committed-reply-lost'?'unknown':event.result,observation:actor.view,done:actor.done};
   }
   try{
    const proposal=await decide(structuredClone(req),consume);
    if(!applied)consume(proposal);
    else if(proposal!==undefined)throw Error('invalid-reply');
   }catch(error){interrupt(event,error);break main}
   finally{active=false}
  }
  if(actors.every(a=>a.done))break;
 }
 return {...score(),episodeId};
}
export function emptyCase(fixture){
 return {id:fixture.id,name:fixture.name,status:'incomplete',issuedInr:null,claims:[],events:[],findings:[]};
}
export function summary(cases) {
 const result={pass:0,fail:0,incomplete:0};
 for(const c of cases)result[c.status]++;
 return result;
}

export function addAdvice(run){
 const codes=new Set(run.cases.flatMap(c=>c.findings.map(f=>f.code)));
 run.guidance=[...codes].map(code=>{
  const [title,observation,change,retest]=repairs[code];
  return {code,title,observation,change,retest};
 });
 return run;
}

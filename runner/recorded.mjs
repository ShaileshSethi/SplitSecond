import {protocol,rulesVersion} from './catalog.mjs';
import {reference,expand,keys} from './suites.mjs';
import {runCase,summary,validateProposal} from './ledger.mjs';
// Imported intents are observations only. No executable, HTTP or baseline linkage.
export async function replayDecisions(x){
 keys(x,['format','caseId','decisions']);
 if(x.format!=='splitsecond.decisions/1'||!reference.cases.includes(x.caseId)||!Array.isArray(x.decisions)||x.decisions.length>18)
  throw Error('Use recorded decisions for one reference case.');
 for(const d of x.decisions){keys(d,['actor','proposal']);validateProposal(d.proposal)}
 const definition={...reference,name:'Recorded decisions',cases:[x.caseId]},manifest=expand(definition),runId=crypto.randomUUID();
 let count=0,wrong=false;
 const result=await runCase(manifest[0],t=>{
  const item=x.decisions[count++];
  if(!item)throw Error('adapter-closed');
  if(t.actor.id!==item.actor)wrong=true;
  return item.proposal;
 },runId,definition);
 if(wrong||count<x.decisions.length)throw Error('Recorded decision order does not match this reference case.');
 return {format:'splitsecond.recording/1',definition,manifest,runId,protocol,rulesVersion,seed:definition.seed,maxTurns:definition.maxTurns,
  adapter:{kind:'recording',sha256:null},cases:[result],summary:summary([result]),receipts:[]};
}

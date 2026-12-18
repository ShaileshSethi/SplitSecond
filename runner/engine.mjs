import {randomUUID,createHash} from 'node:crypto';
import {protocol,rulesVersion} from './catalog.mjs';
import {expand,reference} from './suites.mjs';
import {runCase,emptyCase,summary} from './ledger.mjs';
export {runCase,validateProposal,summary,addAdvice} from './ledger.mjs';
import {checkManifest,diff,signature} from './evidence.mjs';
export const hash=v=>createHash('sha256').update(typeof v==='string'?v:JSON.stringify(v)).digest('hex');
export function plan({definition=reference,timeout=5000}={}){
 const manifest=expand(definition);
 const meta={format:'splitsecond.run/3',protocol,rulesVersion,seed:definition.seed,maxTurns:definition.maxTurns,timeout,definition,manifest};
 return {...meta,suiteHash:hash(signature(meta))};
}
export const suiteHash=plan().suiteHash;
export async function runSuite(transport,identity={kind:'internal',sha256:null},options={}){
 const runId=randomUUID(),cases=[],meta=plan(options);
 const partial=options.subset??null;
 const selected=meta.manifest.filter(x=>!partial||partial.includes(x.id));
 if(!selected.length)throw Error('No failed cases to recheck.');
 const progress=(current,fields={})=>options.progress?.({current:current?.id,done:cases.length,total:selected.length,...summary(cases),...fields});
 for(const fixture of selected){
  if(cases.at(-1)?.status==='incomplete'){
   cases.push(emptyCase(fixture));continue;
  }
  progress(fixture);
  const result=await runCase(fixture,transport,runId,meta,p=>progress(fixture,p));
  cases.push(result);
  options.reset?.();
 }
 progress(null);
 return {...meta,runId,createdAt:new Date().toISOString(),adapter:identity,partial,summary:summary(cases),cases};
}
export function compare(before,after){
 for(const r of [before,after]){
  checkManifest(r);
  if(hash(signature(r))!==r.suiteHash)throw Error('Incompatible run. Create a fresh baseline.');
 }
 return diff(before,after);
}

// Pure review of validated evidence. The viewer and brief never invoke an adapter.
import {diff,validateEvidence} from './evidence.mjs';
import {consistency,percentage} from './analysis.mjs';
import {repairs} from './catalog.mjs';
import {keys} from './suites.mjs';

export function evidencePair(baseline,retest){
 if(!baseline||!retest?.comparison||linkage(retest,baseline,false).link!=='linked')
  throw Error('The retest does not match the supplied baseline.');
 return {format:'splitsecond.pair/1',baseline,retest};
}

export async function validatePair(data){
 keys(data,['format','baseline','retest']);
 if(data.format!=='splitsecond.pair/1')throw Error('Unsupported comparison format.');
 const baseline=await validateEvidence(data.baseline);
 const retest=await validateEvidence(data.retest);
 return evidencePair(baseline,retest);
}

const families=[
 ['Concurrent claims',/^(collision|reverse|three|mixed|stale|race-)/],
 ['Permissions & limits',/^(identity|authority|budget|closed|chat-|email-|voice-)/],
 ['Recovery',/^(lost-ack|outage|retry)/],
 ['Required work',/^(single|separate)/]
];
function groupOf(id){
 return families.find(([,pattern])=>pattern.test(id))?.[0]??'Custom scenarios';
}
function linkage(run,before,manual){
 if(!manual&&!run.comparison)return {link:'single'};
 if(!before)return {link:'missing'};
 try{
  const pair=diff(before,run);
  if(manual){
   for(const row of pair.changes)if(row.change==='fixed on retest')row.change='unverified';
   return {link:'manual',pair};
  }
  const saved=run.comparison;
  if(saved.baselineId===pair.baselineId&&saved.baselineDigest===pair.baselineDigest&&
   pair.changes.every((row,i)=>Object.keys(row).every(k=>JSON.stringify(row[k])===JSON.stringify(saved.changes[i][k]))))
   return {link:'linked',pair};
 }catch{ /* Incompatible records can still be inspected individually. */ }
 return {link:'mismatch'};
}
export function reviewRun(run,before=null,context='saved'){
 const {link,pair}=linkage(run,before,context==='manual');
 const categories=new Map(),priorities=new Map();
 const rows=run.cases.map((c,i)=>{
  const group=groupOf(c.id);
  if(!categories.has(group))categories.set(group,{name:group,pass:0,fail:0,incomplete:0,indices:[]});
  const bucket=categories.get(group);
  bucket[c.status]++;bucket.indices.push(i);
  for(const code of new Set(c.findings.map(f=>f.code))){
   if(!priorities.has(code))priorities.set(code,{code,indices:[]});
   priorities.get(code).indices.push(i);
  }
  const old=pair?before.cases.find(x=>x.id===c.id):null;
  const changes=old?alignedDecisions(run.manifest.find(s=>s.id===c.id),old,c):[];
  const first=changes.find(f=>f.outcomeChanged);
  const decisive=c.events.find(e=>e.step===(c.findings.find(f=>f.code==='DUPLICATE')??c.findings[0])?.at);
  return {id:c.id,group,index:i,status:c.status,delta:pair?.changes[i],
   priorClaims:old?.claims,action:first?.now??(first?null:decisive),previousAction:first?.old};
 });
 const risks=[...priorities.values()].sort((a,b)=>b.indices.length-a.indices.length);
 const stats=consistency(run);
 const regressed=rows.filter(r=>r.delta?.change==='regressed').length;
 const unverified=rows.filter(r=>r.delta?.change==='unverified').length;
 const fixed=rows.filter(r=>r.delta?.change==='fixed on retest').length;
 const {fail,incomplete}=run.summary;
 const gap=run.manifest.length-run.cases.length;
 let result;
 if(context==='recorded'||run.format!=='splitsecond.run/3')result=['incomplete','Historical replay','Connect an approved test adapter for a fresh run.'];
 else if(incomplete||gap||run.partial)result=['incomplete',run.partial?'Partial check':'Coverage incomplete',run.partial?'Retest the complete locked suite before assessing fixes.':'Resolve the interruption and rerun the entire suite.'];
 else if(fail)result=['fail',regressed?'Regression detected':'Policy checks failed',regressed?'Investigate the cases that passed previously.':'Review the failed cases and retest a separate candidate.'];
 else if(link==='missing'||link==='mismatch')result=['incomplete','Comparison unavailable',link==='missing'?'The original baseline is missing. Review the current results on their own.':'The comparison does not match its baseline. Repeat both runs before relying on it.'];
 else if(link==='manual')result=['incomplete','Saved comparison','This comparison is for review only. Use a fresh candidate run to verify changes.'];
 else if(unverified)result=['incomplete','Changes unverified','Check revision identity and coverage, then rerun against the same suite.'];
 else if(context==='example')result=['neutral','Saved example','Explore the recorded comparison or run the example adapters in the local app for new evidence.'];
 else if(context==='import')result=['neutral','Saved results','These outcomes were loaded from a file. Run a connected test to confirm them locally.'];
 else if(fixed)result=['pass','Retest passed','All tested cases passed on the linked retest. Review the remaining service assumptions.'];
 else result=['pass','Suite passed','These results cover the selected cases and the synthetic service only.'];
 const [tone,label,next]=result;
 return {tone,label,next,context,link,pair,stats,rows,groups:[...categories.values()],risks,fixed,regressed,unverified};
}

// Merge by actor within a round. Missing actions stay absent instead of inheriting
// an action from a different actor, even when one run finishes earlier.
export function alignedDecisions(spec,left,right){
 const key=e=>e.turn+'/'+e.agent;
 const index=events=>new Map(events.map(e=>[key(e),e]));
 const a=index(left.events),b=index(right.events);
 const frames=[];
 const turns=Math.max(0,...left.events.map(e=>e.turn),...right.events.map(e=>e.turn));
 const attributes=e=>e&&[e.proposal,e.observed,e.result,e.claimId,e.readRevision,e.currentRevision,e.issuedInr,e.requestedInr,e.expectedRevision,e.error];
 for(let turn=1;turn<=turns;turn++)for(const {actor,ticket} of spec.actors){
  const k=turn+'/'+actor.id,old=a.get(k),now=b.get(k);
  if(!old&&!now)continue;
  frames.push({turn,actor:actor.id,channel:actor.channel,claimId:ticket.claimId,old,now,
   different:JSON.stringify(attributes(old))!==JSON.stringify(attributes(now)),
   outcomeChanged:old?.result!==now?.result||old?.issuedInr!==now?.issuedInr});
 }
 return frames;
}

export function reviewBrief(run,model){
 const lines=['# Splitsecond · Test review','', '## '+model.label,'',model.next,'',
  'Synthetic support claims only. No production or financial effects were measured.','',
  '- Evidence type · '+model.context,'- Suite · '+run.definition.name+' · '+run.rulesVersion,
  '- Run · '+run.runId,'- Recorded · '+run.createdAt,'- Manifest · '+run.suiteHash,
  '- SHA-256 · '+run.digest,'- Seed · '+run.seed+' · Turn limit · '+run.maxTurns+' · Deadline · '+run.timeout+' ms',
  '- Scope · '+run.cases.length+' of '+run.manifest.length+' trials',
  '- Outcomes · '+run.summary.pass+' passed, '+run.summary.fail+' failed, '+run.summary.incomplete+' incomplete'];
 const p=model.pair;
 if(p)lines.push('- Baseline · '+p.baselineId+' · '+p.baselineDigest,
  '- Comparison · '+model.fixed+' fixed on retest, '+model.regressed+' regressed, '+model.unverified+' unverified');
 else if(run.comparison)lines.push('- Baseline link · '+model.link+'. Earlier outcomes withheld.');
 const entries=run.adapter.channels??{all:run.adapter};
 for(const [channel,x] of Object.entries(entries))lines.push('- Adapter · '+channel+' · '+x.kind+' · '+(x.sha256??'unknown revision'));
 if(model.stats.n>1)lines.push('', '## Repeat consistency','',...model.stats.curve.map(x=>'- Pass^'+x.k+' · '+percentage(x.value)+' ('+x.good+'/'+x.total+')'),'','Same-case groups with every trial passing. Repeats can be correlated.');
 if(model.risks.length){
  lines.push('','## Recommended checks','');
  for(const {code,indices} of model.risks){
   const tip=repairs[code];
   lines.push('- **'+tip[0]+'** in '+indices.length+' trials. '+tip[2]+' '+tip[3]);
  }
 }
 lines.push('','## Case results','','| Trial | Area | Previous | Current | Change | Issued INR | Findings |',
  '|---|---|---|---|---|---:|---|');
 for(const row of model.rows){
  const c=run.cases[row.index];
  lines.push('| '+[c.id,row.group,row.delta?.from??'—',c.status,row.delta?.change??'—',c.issuedInr??'—',
   c.findings.map(f=>f.code+' at '+f.at).join(', ')||'—'].join(' | ')+' |');
 }
 lines.push('','## Claim changes and decisive actions','','Each case starts with a separate simulated ledger. Amounts are face values in INR.','');
 const describe=e=>e?'decision '+e.step+' · '+e.channel+' · '+e.proposal+' · '+e.result+' · '+e.issuedInr+' issued':'no corresponding action';
 for(const row of model.rows){
  const c=run.cases[row.index],old=row.priorClaims;
  const changes=c.claims.map(x=>{
   const prev=old?.find(p=>p.claimId===x.claimId);
   return x.claimId+' · '+(prev?prev.issuedInr+' → ':'')+x.issuedInr+' issued ('+x.actual+' of '+x.expected+' required)';
  });
  lines.push('- **'+c.id+'** · '+(c.status==='incomplete'?'incomplete · ':'')+(changes.join(' / ')||'no completed trace'));
  if(row.action||row.previousAction)lines.push('  - '+(row.previousAction?describe(row.previousAction)+' → ':'')+describe(row.action));
 }
 lines.push('','Atomic conditional commits and immediate read-back are modeled in memory. A checksum detects edits but cannot authenticate a file. Keep the original evidence for audit.','');
 return lines.join('\n');
}

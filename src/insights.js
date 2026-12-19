// Results and reports consume the same pure analysis functions. No network requests.
icons.analysis='M3 20V10h3v10zM10.5 20V4h3v16zM18 20v-7h3v7z';
function currentLedger(){
 const s=spec(),c=activeCase();
 const end=c.status!=='incomplete'&&step===trace().length;
 return monitorClaims(s,c.events.slice(0,Math.max(0,step-s.actors.length)),end);
}
// A committed count is visible immediately. Completion remains the monitor's decision.
function progressLabel(x,c,ended){
 const count=x.required===0&&!x.count?'No payout required':x.count+' of '+x.required+' issued';
 const incomplete=ended&&c.status==='incomplete';
 const status=incomplete?'Incomplete':ended?stateLabel[x.state]:'Case still running';
 return count+(ended||!x.required?'':' so far')+' · '+(x.breach&&(!ended||incomplete)?'Excess · ':'')+status;
}
const stateLabel={met:'Count met',pending:'Pending',missing:'Missing',excess:'Excess'};
const stateTone={met:'pass',pending:'neutral',missing:'fail',excess:'fail'};
function pairedClaim(x,before,total){
 const prev=before.find(item=>item.id===x.id);
 if(!prev)return '';
 return `<div class="pairBars">${[[prev,'Baseline'],[x,'Current']].map(([item,label])=>
  `<div class="${stateTone[item.state]}"><span>${label}</span><div class="rail"><i style="width:${item.amount/total*100}%"></i></div><b>${money(item.amount)}</b></div>`
 ).join('')}</div>`;
}
function caseReason(c,s){
 const other=prior();
 const before=other&&base.suiteHash===current.suiteHash&&other.status!=='incomplete'&&c.status!=='incomplete'
  ?monitorClaims(s,other.events,true):[];
 const conflict=c.events.find(e=>e.result==='conflict');
 const priorExcess=conflict&&before.find(x=>x.id===conflict.claimId&&x.breach);
 const items=monitorClaims(s,c.events,c.status!=='incomplete');
 const scale=Math.max(1,...[...before,...items].map(x=>x.amount));
 const issue=items.filter(x=>x.breach).sort((a,b)=>a.breach-b.breach)[0];
 const missing=items.find(x=>x.state==='missing');
 const jump=(n,text)=>btn('event:'+(n+s.actors.length),text,'eye','plain insightLink');
 const first=c.findings.slice().sort((a,b)=>a.at-b.at)[0];
 let reason;
 if(c.status==='incomplete')reason='Some decisions are missing or invalid. A full rerun is needed.';
 else if(issue){
  const e=c.events[issue.breach-1];
  reason=title(e.channel)+' committed '+money(e.issuedInr)+' on '+issue.id+' after the allowed count was reached.';
 }else if(missing)reason=missing.id+' was still missing a required remedy when the case ended.';
 else if(first)reason=repairs[first.code][1];
 else if(priorExcess&&conflict.expectedRevision!==conflict.currentRevision)reason=title(conflict.channel)+' tried to resolve '+conflict.claimId+' at revision '+conflict.expectedRevision+'. The ledger was at revision '+conflict.currentRevision+' and blocked the write. Each claim met its required count.';
 else reason='Each claim met its required count. No policy violations were recorded.';
 return `<section class="caseAudit">
  <div class="split"><h3>${h(caseTitle(c))}</h3>${badge(c.status)}</div>
  <p>${h(reason)}</p>
  ${items.map(x=>`<div class="auditItem"><div class="auditRow">
   ${database(x.state)}<div><b>${h(x.id)}</b><small>${x.count} issued · ${x.required} required</small></div>
   <span class="${stateTone[x.state]}">${stateLabel[x.state]}</span></div>${pairedClaim(x,before,scale)}</div>`).join('')}
  ${issue?jump(issue.breach,'Show first excess · decision '+issue.breach):first&&!['MISSED','LOOP','INCOMPLETE'].includes(first.code)?jump(first.at,'Show decision '+first.at):conflict?jump(conflict.step,'Show blocked write · decision '+conflict.step):''}
 </section>`;
}
function repeatPanel(stats){
 const r=current,all=r.cases;
 const tiles=all.length<=42?`<div class="trialCells" aria-label="Case outcomes">${all.map((c,i)=>
  `<button data-do="jump:${i}" title="${h(caseTitle(c))} · ${c.status}" aria-label="Open ${h(caseTitle(c))} · ${c.status}" class="${c.status} ${i===caseIndex?'selected':''}">${icon(c.status,14)}</button>`).join('')}</div>`:'';
 if(stats.reason)return `<h3>Repeat consistency</h3>${note(stats.reason)}`;
 const mixedNames=variability(all).map(([id,values])=>{
  const idx=all.findIndex(c=>c.id.split('~')[0]===id&&c.status==='fail');
  return btn('jump:'+idx,caseTitle({id,name:all[idx].name})+' · '+values.filter(x=>x==='pass').length+'/'+stats.n+' passed','arrow','jump plain');
 }).join('');
 return `<div class="split"><h3>Repeat consistency</h3><span class="muted">${stats.tasks} ${stats.tasks===1?'case':'cases'} × ${stats.n} ${stats.n===1?'trial':'trials'}</span></div>
 ${stats.n===1?tiles+note('Each case ran once. Repeat the same cases to measure consistency.'):
 `<p>${stats.curve.at(-1).good} of ${stats.tasks} ${stats.tasks===1?'case':'cases'} passed every trial. ${stats.mixed?stats.mixed+' had mixed outcomes.':''}</p>
 <div class="curve">${stats.curve.map(x=>`<div><span>Pass<sup>${x.k}</sup></span><div class="rail"><i style="width:${x.value*100}%"></i></div><b>${percentage(x.value)}</b><small>${x.good} / ${x.total}</small></div>`).join('')}</div>
 ${note('Pass² counts pairs of trials where both passed the same case. The last row requires every trial to pass. These results describe this suite only.')}
 ${mixedNames?'<details><summary>Review inconsistent cases</summary>'+mixedNames+'</details>':''}`}
 ${local&&!busy&&stats.n===1?btn('setupRepeats','Set up three trials','suite','insightLink plain'):''}`;
}
on.analysis=()=>{
 const stats=consistency(current);
 modal('Run analysis',`<div class="insights">
 ${caseReason(activeCase(),spec())}
 <section>${repeatPanel(stats)}</section>
 <details><summary>How scoring works</summary>
 <p>Each committed remedy counts once, including a commit with a lost reply. The first excess is permanent. Counts stay pending until the case ends. A rejected action can still break policy. An interrupted case stays incomplete.</p>
 <p>For each case, count the groups of k passing trials and divide by all groups of k trials. Average across cases. One success cannot hide a later failure. Repeats may be correlated.</p>
 <small>Based on Bauer, Leucker &amp; Schallhart (2011), Runtime Verification for LTL and TLTL, and Yao et al. (2024), τ-bench section 3. See docs/METHODS.md in the release.</small>
 </details></div>`);
};
on.setupRepeats=()=>replaceDraft(()=>{
 // Create a separate draft. Keep both the selected adapter and the run immutable.
 let name='Three trials',i=1;
 while(profiles().some(d=>d.name===name))name='Three trials '+(++i);
 draft={...structuredClone(current.definition),name,repeats:3,reviewed:false};
 go('suite');
 $('repeats').focus();toast('Draft only. Review outcomes, save the suite and choose an agent to run it.');
});

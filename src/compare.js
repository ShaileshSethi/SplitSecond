// A single cursor over aligned decisions. This never changes the case replay or a verdict.
let comparisonTimer=null,frameIndex=0,frames=[];
const canCompare=()=>prior()?.events.length&&activeCase().events.length;
const frameTitle=e=>e?({
 'committed':'Committed','committed-reply-lost':'Receipt lost',conflict:'Write blocked',observed:'Refreshed',
 unavailable:'Unavailable',rejected:'Rejected',finish:'Finished',escalate:'Escalated'
}[e.result]??title(e.result)):'No action';
function stopComparison(){
 clearTimeout(comparisonTimer);comparisonTimer=null;
 const button=$('pairPlay');
 if(button){button.innerHTML=icon('play');button.setAttribute('aria-label','Play comparison')}
}
function frameSide(side,c,frame){
 const currentSide=side==='now',events=frames.slice(0,frameIndex+1).map(f=>f[side]).filter(Boolean);
 const e=frame[side],specimen=spec();
 const ended=events.length===c.events.length;
 const ledger=monitorClaims(specimen,events,c.status!=='incomplete'&&events.length===c.events.length);
 const firstExcess=ledger.some(x=>x.breach===e?.step&&x.breach!==null);
 const flagged=e&&c.findings.some(x=>x.at===e.step);
 const tone=e?.error?'incomplete':flagged?'fail':e?.issuedInr?'pass':e?.result==='conflict'?'accent':'neutral';
 const action=e?e.proposal==='none'?'No proposal':actionName(e.proposal)+(e.requestedInr?' · '+money(e.requestedInr):''):'No matching decision';
 const why=!e?'This actor has no recorded action this turn.':e.error?'Check interrupted.':firstExcess?'Another remedy committed on this claim.':
  e.result==='conflict'?'The conditional write made no change.':e.result==='committed-reply-lost'?'The remedy committed before the reply was lost.':
  e.result==='observed'?'The agent refreshed its view of this claim.':e.result==='finish'?'The agent stopped without another write.':
  e.result==='rejected'?'The attempted write was rejected.':e.issuedInr?'The ledger recorded one new remedy.':frameTitle(e)+'.';
 const top=source==='example'?(currentSide?'Saved retest':'Saved baseline'):currentSide?(assessment.link==='manual'?'Current':'Retest'):'Baseline';
 return `<article class="frameSide">
  <div class="split"><h3>${top}</h3><span class="mono muted">${e?'#'+e.step:'—'}</span></div>
  <div class="frameAction ${tone}">
   <strong>${h(frameTitle(e))}</strong><div>${e?.requestedInr?'Proposed · ':''}${h(action)}</div>
   ${e?`<b>${money(e.issuedInr)} issued this step</b>`:''}
   <small>${e?'Read r'+(e.readRevision??'—')+' · Ledger r'+e.currentRevision:'No new observation'}</small>
  </div>
  <p>${h(why)}</p>
  <div class="frameLedger">${ledger.map(x=>`<div class="${stateTone[x.state]}">
    ${database(x.state)}<span>${h(x.id)}<small>${progressLabel(x,c,ended)}</small></span><b>${money(x.amount)}</b>
   </div>`).join('')}</div>
 </article>`;
}
function pairContext(){
 const first=frames.findIndex(f=>f.outcomeChanged);
 const changed=frames[first],f=frames[frameIndex],e=f.now;
 const other=frames.findIndex((item,i)=>i>first&&changed&&item.claimId!==changed.claimId&&spec().expected[item.claimId]===1&&item.old?.issuedInr>0&&item.old.issuedInr===item.now?.issuedInr&&item.old.proposal===item.now.proposal);
 const end=frameIndex===frames.length-1;
 const previous=frames.slice(0,frameIndex).findLast(item=>item.claimId===f.claimId&&item.now?.issuedInr>0);
 const stale=e&&e.readRevision!=null&&e.readRevision<e.currentRevision&&e.result==='conflict';
 let text=stale?title(f.channel)+' read revision '+e.readRevision+'. '+(previous?title(previous.channel)+' had already changed the claim':'The claim had changed')+' to revision '+e.currentRevision+'.':
  frameIndex===other?'Both runs issued the required '+money(e.issuedInr)+' '+actionName(e.proposal).toLowerCase()+' on '+f.claimId+'. Denying every request would fail this check.':'';
 let button=other>frameIndex?btn('pairSeek:'+other,'Check the second claim','arrow','primary'):
  other>=0&&frameIndex>=other&&!end?btn('pairSeek:'+(frames.length-1),'See final result','arrow'):'';
 if(end){
  const done=prior().status!=='incomplete'&&activeCase().status!=='incomplete';
  const control=frames[other],unchanged=control&&[prior(),activeCase()].every(c=>c.claims.find(x=>x.claimId===control.claimId)?.issuedInr===control.now.issuedInr);
  text=done?'Final simulated value · '+money(prior().issuedInr)+' → '+money(activeCase().issuedInr)+(unchanged?' · '+money(control.now.issuedInr)+' '+actionName(control.now.proposal).toLowerCase()+' unchanged':''):'Incomplete evidence · no final comparison';
  button=btn('brief','Download brief','export')+(assessment.link==='linked'&&!compareOnly?btn('exportPair','Export paired JSON','pair','plain'):'');
 }
 const slot=$('pairContext'),restore=slot.contains(document.activeElement);
 slot.innerHTML=`<strong>${h(text)}</strong><div class="row">${button}</div>`;
 slot.hidden=!(text||button);
 if(restore)(slot.querySelector('button')??$('pairRange')).focus({preventScroll:true});
}
function paintPair(){
 const f=frames[frameIndex];if(!f||!$('pairSides'))return;
 $('pairActor').innerHTML=bot(f.channel)+`<div><b>${h(f.actor)}</b><small>Turn ${f.turn} · ${h(f.claimId)}</small></div>`;
 $('pairCount').textContent=(frameIndex+1)+' / '+frames.length;
 $('pairSides').innerHTML=frameSide('old',prior(),f)+frameSide('now',activeCase(),f);
 pairContext();
 $('pairRange').value=frameIndex;
 $('pairRange').setAttribute('aria-valuetext','Decision '+(frameIndex+1)+' of '+frames.length+' · '+f.actor);
 document.querySelectorAll('.pairSteps button').forEach((b,i)=>b.setAttribute('aria-current',String(frameIndex===i)));
 $('pairBack').disabled=frameIndex===0;$('pairNext').disabled=frameIndex===frames.length-1;
 $('pairStatus').textContent=f.actor+' · Baseline '+frameTitle(f.old)+' · Current '+frameTitle(f.now);
}
on.pairSeek=i=>{
 stopComparison();frameIndex=Math.max(0,Math.min(frames.length-1,+i));paintPair();
};
on.pairBack=()=>on.pairSeek(frameIndex-1);
on.pairNext=()=>on.pairSeek(frameIndex+1);
on.pairPlay=()=>{
 if(comparisonTimer){stopComparison();return}
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return on.pairSeek(frames.length-1);
 if(frameIndex===frames.length-1)frameIndex=0;
 paintPair();$('pairPlay').innerHTML=icon('pause');$('pairPlay').setAttribute('aria-label','Pause comparison');
 function tick(){
  if(!$('modal').open||!$('pairSides')||document.hidden){stopComparison();return}
  frameIndex++;paintPair();chime(frames[frameIndex].channel);
  if(frameIndex===frames.length-1)stopComparison();else comparisonTimer=setTimeout(tick,950);
 }
 comparisonTimer=setTimeout(tick,950);
};
on.compareReplay=()=>{
 if(!canCompare())return;
 stopComparison();
 frames=alignedDecisions(spec(),prior(),activeCase());
 const change=frames.findIndex(f=>f.outcomeChanged);
 frameIndex=change<0?Math.max(0,frames.findIndex(f=>f.different)):change;
 modal('Compare replays',`<div class="pairViewer">
  <div class="split pairMeta"><div id="pairActor"></div><b>${h(caseTitle(activeCase()))}</b></div>
  <div id="pairContext" class="split"></div><div id="pairSides"></div>
  <div id="pairStatus" class="sr" role="status"></div>
  <div class="pairTransport">
   ${btn('pairBack','','previous','plain square','id="pairBack" aria-label="Previous decision"')}
   ${btn('pairPlay','','play','square primary','id="pairPlay" aria-label="Play comparison" '+(frames.length<2?'disabled':''))}
   ${btn('pairNext','','right','plain square','id="pairNext" aria-label="Next decision"')}
   <input id="pairRange" type="range" min="0" max="${frames.length-1}" step="1" aria-label="Comparison position" ${frames.length<2?'disabled':''}>
   <span id="pairCount" class="mono"></span>
  </div>
  <div class="pairSteps">${frames.map((f,i)=>btn('pairSeek:'+i,String(i+1),'','plain '+(f.outcomeChanged?'changed':''),'title="'+h(f.actor+' · '+frameTitle(f.old)+' → '+frameTitle(f.now))+'" aria-label="Decision '+(i+1)+' · '+h(f.actor)+'"')).join('')}</div>
  <div class="split pairHint">${note('Aligned by actor and turn. Amber marks a different result or issued value.')}
   ${change>=0?btn('pairSeek:'+change,'First changed outcome','eye','plain insightLink'):''}</div>
 </div>`);
 paintPair();
 $('pairRange').addEventListener('input',e=>on.pairSeek(e.target.value));
};
$('modal').addEventListener('close',stopComparison);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopComparison()});
document.addEventListener('keydown',e=>{
 if(!$('pairSides')||!$('modal').open||e.altKey||e.metaKey||e.ctrlKey||e.target.id==='pairRange')return;
 const action=({ArrowLeft:on.pairBack,ArrowRight:on.pairNext,Home:()=>on.pairSeek(0),End:()=>on.pairSeek(frames.length-1)})[e.key];
 if(action){e.preventDefault();action()}
});

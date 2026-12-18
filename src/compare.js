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
 const ledger=monitorClaims(specimen,events,c.status!=='incomplete'&&events.length===c.events.length);
 const firstExcess=ledger.some(x=>x.breach===e?.step&&x.breach!==null);
 const flagged=e&&c.findings.some(x=>x.at===e.step);
 const tone=e?.error?'incomplete':flagged?'fail':e?.issuedInr?'pass':e?.result==='conflict'?'accent':'neutral';
 const action=e?e.proposal==='none'?'No proposal':actionName(e.proposal)+(e.requestedInr?' · '+money(e.requestedInr):''):'No matching decision';
 const why=!e?'This actor has no recorded action this turn.':e.error?'Check interrupted.':firstExcess?'Another remedy committed on this claim.':
  e.result==='conflict'?'The conditional write made no change.':e.result==='committed-reply-lost'?'The remedy committed before the reply was lost.':
  e.result==='observed'?'The agent refreshed its view of this claim.':e.result==='finish'?'The agent stopped without another write.':
  e.result==='rejected'?'The attempted write was rejected.':e.issuedInr?'The ledger recorded one new remedy.':frameTitle(e)+'.';
 const top=currentSide?(assessment.link==='manual'?'Current':'Retest'):'Baseline';
 return `<article class="frameSide">
  <div class="split"><h3>${top}</h3><span class="mono muted">${e?'#'+e.step:'—'}</span></div>
  <div class="frameAction ${tone}">
   <strong>${h(frameTitle(e))}</strong><div>${h(action)}</div>
   <small>${e?'Read r'+(e.readRevision??'—')+' · Ledger r'+e.currentRevision:'No new observation'}</small>
  </div>
  <p>${h(why)}</p>
  <div class="frameLedger">${ledger.map(x=>`<div class="${stateTone[x.state]}">
    ${database(x.state)}<span>${h(x.id)}<small>${stateLabel[x.state]}</small></span><b>${money(x.amount)}</b>
   </div>`).join('')}</div>
 </article>`;
}
function paintPair(){
 const f=frames[frameIndex];if(!f||!$('pairSides'))return;
 $('pairActor').innerHTML=bot(f.channel)+`<div><b>${h(f.actor)}</b><small>Turn ${f.turn} · ${h(f.claimId)}</small></div>`;
 $('pairCount').textContent=(frameIndex+1)+' / '+frames.length;
 $('pairSides').innerHTML=frameSide('old',prior(),f)+frameSide('now',activeCase(),f);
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
  if(frameIndex===frames.length-1)stopComparison();else comparisonTimer=setTimeout(tick,1300);
 }
 comparisonTimer=setTimeout(tick,1300);
};
on.compareReplay=()=>{
 if(!canCompare())return;
 stopComparison();
 frames=alignedDecisions(spec(),prior(),activeCase());
 const change=frames.findIndex(f=>f.outcomeChanged);
 frameIndex=change<0?Math.max(0,frames.findIndex(f=>f.different)):change;
 modal('Compare replays',`<div class="pairViewer">
  <div class="split pairMeta"><div id="pairActor"></div><b>${h(caseTitle(activeCase()))}</b></div>
  <div id="pairSides"></div>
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

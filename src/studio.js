// Channel map, keyboard shortcuts and optional sound cues.
Object.assign(icons,{
 more:'M4 12h.1M12 12h.1M20 12h.1M3 12a1 1 0 1 0 2 0 1 1 0 1 0-2 0m8 0a1 1 0 1 0 2 0 1 1 0 1 0-2 0m8 0a1 1 0 1 0 2 0 1 1 0 1 0-2 0',
 menu:'M3 6h18M3 12h18M3 18h18',
 tests:'M2 12h5l3-8 4 16 3-8h5',
 agents:'M9 3h6v5H9zM2 16h7v5H2zM15 16h7v5h-7zM12 8v4m-7 4v-4h14v4',
 command:'M9 9H6a3 3 0 1 1 3-3v12a3 3 0 1 1-3-3h12a3 3 0 1 1-3 3V6a3 3 0 1 1 3 3H9',
 sound:'M3 10v4h4l5 4V6l-5 4zM16 8q4 4 0 8m3-11q7 7 0 14',
 silent:'M3 10v4h4l5 4V6l-5 4zM16 10l5 5m0-5-5 5',
 flow:'M3 3h6v6H3zM3 15h6v6H3zM15 9h6v6h-6zM9 6q3 0 3 3t3 3m-6 6q3 0 3-3t3-3',
 lanes:'M3 5h18M3 12h18M3 19h18M6 3v4m9 3v4m-5 3v4',
 inspect:'M15.5 15.5 21 21M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0M7 10.5h2l1-3 1.5 6 1-3H14',
 swap:'M3 7h17l-4-4M21 17H4l4 4',
 layers:'M3 8c0-5 18-5 18 0s-18 5-18 0v8c0 5 18 5 18 0V8M3 12c0 5 18 5 18 0',
 shield:'M12 2l8 3v6c0 6-4 9-8 11-4-2-8-5-8-11V5zM8 12l3 3 5-6',
 bolt:'M14 2 4 14h7l-1 8 10-12h-7z',
 dot:'M12 7a5 5 0 1 0 0 10 5 5 0 1 0 0-10',
 filter:'M3 6h18M6 12h12M9 18h6',
 external:'M5 19 19 5M7 5h12v12'
});
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});

// Local cues. The audio context is created only by the sound switch.
let audioContext,sonic=false;
function audioButton(){
 const description=sonic?'Mute sound cues':'Enable sound cues';
 return btn('sound','',sonic?'sound':'silent','square plain sound',`aria-label="${description}" title="${description}" aria-pressed="${sonic}"`);
}
function chime(kind){
 if(!sonic||!audioContext||document.hidden)return;
 const notes={open:[293.66,440,554.37,659.25],pass:[440,554.37,659.25,880],fail:[440,349.23,293.66],incomplete:[349.23,293.66],start:[293.66,440,587.33],chat:[554.37],email:[659.25],voice:[440]}[kind];
 if(!notes)return;
 const ctx=audioContext;
 notes.forEach((hz,i)=>{
  const time=ctx.currentTime+i*.104,osc=ctx.createOscillator(),amp=ctx.createGain();
  osc.frequency.value=hz;osc.type='sine';
  amp.gain.setValueAtTime(.0001,time);
  amp.gain.exponentialRampToValueAtTime(notes.length===1?.022:.042,time+.019);
  amp.gain.exponentialRampToValueAtTime(.0001,time+.63);
  osc.connect(amp).connect(ctx.destination);osc.start(time);osc.stop(time+.65);
 });
}
on.sound=async()=>{
 if(!sonic){
  audioContext??=new AudioContext();
  await audioContext.resume();sonic=true;chime('open');
 }else{sonic=false;await audioContext.close();audioContext=null}
 const control=document.querySelector('button.sound');
 if(control){control.outerHTML=audioButton();document.querySelector('button.sound').focus({preventScroll:true})}
 say(sonic?'Sound cues enabled':'Sound muted');
};
function updateActions(input=''){
 const search=input.toLowerCase().trim();
 const commands=[...Object.entries(pages).map(([key,label])=>['go:'+key,label,key]),
  ['showAnalysis','Run analysis','analysis'],['showReport','Run details','tests'],['showExport','Export current evidence','export'],['help','Quick start','help'],
  ...current.cases.map((c,i)=>['jump:'+i,caseTitle(c)+' · '+c.status,c.status])];
 $('matches').innerHTML=commands.filter(([,name])=>name.toLowerCase().includes(search)).map(([key,name,ico])=>btn(key,name,ico,'jump plain')).join('')||note('No matching actions or cases.');
}
on.showAnalysis=()=>{go('tests');on.analysis()};
on.showReport=()=>{go('tests');on.metadata()};
on.showExport=()=>{go('tests');on.export()};
on.jump=i=>{filter='all';query='';selectCase(+i);go('tests');document.querySelector('.caseTitle')?.focus({preventScroll:true})};
on.palette=()=>{
 modal('Quick actions',`<label class="search">${icon('search')}<input id="jump" placeholder="Find a page, action or test case" aria-label="Find a page, action or test case" autocomplete="off"></label><div id="matches"></div>`);
 updateActions();$('jump').focus();
};
document.addEventListener('keydown',e=>{
 if($('collisionGuide').open)return;
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'&&!$('modal').open&&!$('casePanel')?.open){e.preventDefault();on.palette()}
 if(!$('matches'))return;
 const choices=[$('jump'),...$('matches').querySelectorAll('button')];
 const idx=choices.indexOf(e.target);
 if(idx<0)return;
 if(e.key==='Enter'){e.preventDefault();choices[idx||1]?.click()}
 if(['ArrowDown','ArrowUp'].includes(e.key)){
  e.preventDefault();choices[(idx+(e.key==='ArrowUp'?-1:1)+choices.length)%choices.length].focus();
 }
});

// Original folded channel symbols. A shared 48-unit grid keeps the silhouettes legible at compact widths.
function bot(ch){
 const glyphs={
 chat:`<path fill="#af4c1c" d="M4 11 9 6h27l7 7v20l-5 5H23l-9 6-3-3v-5l-7-6z"/>
  <path fill="#fc792b" d="M4 11a5 5 0 0 1 5-5h26a5 5 0 0 1 5 5v17a5 5 0 0 1-5 5H21l-10 8v-8H9a5 5 0 0 1-5-5z"/>
  <path fill="#ffaf69" d="M4 24V11a5 5 0 0 1 5-5h26q3 0 4.3 2.5z"/>
  <path stroke="#301907" stroke-width="3.2" stroke-linecap="round" d="M13 17h18m-18 7h11"/>`,
 email:`<path fill="#a94917" d="M3 12h39l3 3v21l-3 4H7l-4-4z"/>
  <rect fill="#ee6321" x="3" y="9" width="40" height="28" rx="4"/>
  <path fill="#ff9144" d="M3 34 22 18l21 16-2.4 3H6z"/>
  <path fill="#ad481b" d="m3 13 20 17 20-17-4-2H7z"/>
  <path fill="#ffc284" d="M4 10q1-1 3-1h32q2 0 3 1L25 24q-2 2-4 0z"/>
  <path fill="#ff9e52" d="M4 10q1-1 3-1h31L14 18z"/>`,
 voice:`<path fill="none" stroke="#f87b2d" stroke-width="5.5" d="M6.5 28v-5a17.5 17.5 0 0 1 35 0v5"/>
  <path d="M6.5 22A17.5 17.5 0 0 1 36 10" stroke="#ffb471" stroke-width="5.5" fill="none"/>
  <path d="M41 28v3c0 7-5 10-13 10" stroke="#ffac65" stroke-width="3.2" fill="none"/>
  <rect x="3" y="20" width="10" height="15" rx="4" fill="#fa7a29"/><rect x="35" y="20" width="10" height="15" rx="4" fill="#e15b1b"/>
  <rect x="35" y="20" width="6" height="15" rx="3" fill="#ffad5b"/><rect x="3" y="20" width="6" height="15" rx="3" fill="#ffbd78"/>
  <rect x="21" y="38" width="11" height="6" rx="3" fill="#ff832e"/>
  <path stroke="#ffc891" stroke-width="2.4" fill="none" stroke-linecap="round" d="M18 25v3m4-7v10m4-13v15m4-10v5"/>`
 };
 return `<svg class="bot ${ch}" viewBox="0 0 48 48" aria-hidden="true">${glyphs[ch]}</svg>`;
}
function database(state){
 const check=state==='met'?'m17 14 5 3 9-6':state==='pending'?'M19 14h10':'m22 10 4 5m2 3h.1';
 return `<svg class="db ${stateTone[state]}" viewBox="0 0 48 48" aria-hidden="true" fill="currentColor">
  <path opacity=".34" d="M3 28 24 17l21 11v5L24 44 3 33z"/>
  <path opacity=".63" d="M3 20 24 9l21 11v5L24 36 3 25z"/>
  <path d="M3 13 24 2l21 11v4L24 28 3 17z"/>
  <path fill="#131618" opacity=".33" d="M3 13l21 11v4L3 17zm21 19 21-11v4L24 36zm0 8 21-11v4L24 44z"/>
  <path fill="#fff" opacity=".14" d="M3 13 24 2l10 5-22 11z"/>
  <path d="${check}" stroke="#17191b" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" fill="none"/></svg>`;
}
let mode='flow';
function switcher(){
 const target=mode==='flow'?'lanes':'flow';
 return btn('mode:'+target,target==='lanes'?'Timeline':'Agent flow',target,'plain viewSwitch',`title="Show ${target==='lanes'?'timeline':'agent flow'}"`);
}
on.mode=k=>{
 mode=k;draw();document.querySelector('.viewSwitch')?.focus({preventScroll:true});
};
function stage(){
 if(mode==='lanes')return timeline();
 return flowMap();
}
// Keep the channel nodes and paths mounted when only the replay cursor changes.
function updateFlow(){
 const live=$('stage').querySelector('.links'),template=document.createElement('template');
 template.innerHTML=flowMap();
 const next=template.content.querySelector('.links');
 if(!live||live.children.length!==next.children.length){$('stage').replaceChildren(template.content);return}
 for(const [i,node] of [...live.children].entries()){
  const fresh=next.children[i];
  if(node.outerHTML===fresh.outerHTML)continue;
  for(const {name,value} of fresh.attributes)if(node.getAttribute(name)!==value)node.setAttribute(name,value);
  if(node.matches('.wire')){
   const packet=node.querySelector('.packet'),updated=fresh.querySelector('.packet');
   for(const {name,value} of updated.attributes)packet.setAttribute(name,value);
   packet.innerHTML=updated.innerHTML;
   if(node.matches('.travelling'))for(const anim of node.querySelector('.signal').getAnimations())anim.currentTime=0;
  }else node.innerHTML=fresh.innerHTML;
 }
}
function flowMap(){
 const c=activeCase(),s=spec(),events=trace(),shown=events.slice(0,step),ledger=currentLedger();
 const point=(i,n)=>100*(i+.5)/n;
 const actors=s.actors.map(({actor,ticket},i)=>{
  const j=shown.findLastIndex(e=>e.agent===actor.id);
  const e=shown[j],ch=actor.channel;
  const hit=e&&c.findings.some(f=>f.at===e.step);
  const tone=hit?c.status:e?.issuedInr?'pass':e?.result==='conflict'?'incomplete':ch;
  const from=point(i,s.actors.length);
  const siblings=s.actors.filter(a=>a.ticket.claimId===ticket.claimId);
  const port=siblings.findIndex(a=>a.actor.id===actor.id)-(siblings.length-1)/2;
  const to=point(s.claims.findIndex(x=>x.id===ticket.claimId),s.claims.length)+port*7;
  const extra=e?.issuedInr&&events.slice(0,j).some(x=>x.claimId===e.claimId&&x.issuedInr);
  const label=e?.issuedInr?'+'+money(e.issuedInr)+(extra?' extra':''):e?.result==='finish'&&e.observed==='resolved'?'Closed':e?eventText(e):'Waiting';
  const linkIndex=e?j+1:i+1;
  const name=s.actors.filter(a=>a.actor.channel===ch).length>1?actor.id:title(ch)+' agent';
  const caption=actionName(ticket.requestedAction);
  const travel=timer&&j===step-1&&e?(e.issuedInr?'travelling':e.result==='conflict'?'travelling stopped':'observing'):'';
  const path=`M0 ${from} H50 C 77 ${from} 66 ${to} 94 ${to} H100`;
  return `<button type="button" data-do="actor:${i}" class="actor ${ch} ${step&&j===step-1&&(timer||step!==events.length)?'acting':''}" style="top:${from}%" aria-label="Inspect ${h(actor.id)} · ${h(caption)}">
   ${bot(ch)}<span><b>${h(name)}</b><small>${h(caption)}</small></span><i></i></button>
   <div class="wire ${tone} ${e?'':'pending'} ${travel}">
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="${path}" class="trail"/><path d="${path}" pathLength="100" class="signal"/></svg><i class="port" style="top:${to}%"></i>
    <button data-do="seek:${linkIndex}" style="top:${from}%" title="Event ${linkIndex} · ${h(actor.id)}" aria-label="Go to event ${linkIndex} · ${h(actor.id)} · ${h(label)}" class="packet ${tone}">${icon(hit?c.status:e?.issuedInr?'pass':e?.result==='conflict'?'rewind':e?.read?'eye':'dot',14)}${h(label)}</button>
   </div>`;
 }).join('');
 const claims=s.claims.map((claim,i)=>{
  const {required,amount,state}=ledger[i];
  const ended=step===events.length,tone=stateTone[state],hint=progressLabel(ledger[i],c,ended);
  const last=shown.findLast(e=>e.claimId===claim.id&&!e.read);
  const revision=last?last.currentRevision+Number(last.issuedInr>0):claim.revision;
  const expected=required*claim.valueInr,extra=Math.max(0,amount-expected);
  return `<button type="button" style="top:${point(i,s.claims.length)}%" class="vault ${tone} ${s.claims.length>1?'multiple':''}" data-do="claim:${i}" title="${hint}" aria-label="Inspect claim ${claim.id} · ${money(amount)} issued · ${hint}">
   <span class="claimName">${database(state)}<b>${h(claim.id)} · r${revision}</b></span>
   <span class="payout ${amount>=1000000?'long':''}">${money(amount)} <small>issued${ended&&c.status!=='incomplete'?'':' so far'}</small></span>
   <span class="claimMath">${money(expected)} expected · ${money(extra)} extra</span>
   <span class="claimProgress">${hint}</span></button>`;
 }).join('');
 return `<div class="constellation" style="--n:${s.actors.length};--claims:${s.claims.length}"><div class="links">${actors}${claims}</div></div>`;
}
function traceLinks(keep){
 return trace().map((e,j)=>keep(e)?`<button data-do="event:${j+1}" class="jump plain"><span class="mono ${e.channel}">${j+1}</span>${icon(e.channel)} ${e.agent} · ${h(eventText(e))} ${e.issuedInr?' +'+money(e.issuedInr):''}${icon('right')}</button>`:'').join('');
}
on.event=i=>{on.dismiss();seek(+i)};
on.actor=i=>{
 const {actor,ticket,policy}=spec().actors[i],entry=current.adapter.channels?.[actor.channel]??current.adapter;
 modal(title(actor.channel)+' agent',`<div class="persona ${actor.channel}">${bot(actor.channel)}<div><h2>${actor.id}</h2>${h(adapterLabel(entry))}</div></div>`+
 pairs([['Claim',ticket.claimId],['Request',actionName(ticket.requestedAction)],['Amount',money(ticket.amountInr)],['Role limit',money(policy.limitInr)],['Allowed',policy.allowed.map(actionName).join(', ')||'None']])+
 '<h3>Recorded events</h3>'+traceLinks(e=>e.agent===actor.id)+(local?btn('go:agents','Configure next run','agents','wide'):''));
};
on.claim=i=>{
 const x=spec().claims[i],row=activeCase().claims.find(a=>a.claimId===x.id);
 const now=currentLedger()[i];
 modal('Claim '+x.id,'<div class="auditRow">'+database(now.state)+'<div><b>'+progressLabel(now,activeCase(),step===trace().length)+'</b><small>At replay step '+step+' · '+now.count+' of '+now.required+' required</small></div></div>'+
 (now.breach?btn('event:'+(spec().actors.length+now.breach),'Show first excess · decision '+now.breach,'eye','plain insightLink'):'')+
 pairs([['Face value',money(x.valueInr)],['At start',x.status+' · r'+x.revision],['Expected',spec().expected[x.id]],['Final count',row?.actual],['Final value',money(row?.issuedInr)]])+'<h3>Recorded events</h3>'+traceLinks(e=>e.claimId===x.id));
};

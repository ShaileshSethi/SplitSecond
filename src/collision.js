// A private exercise. No run, custom simulator state or evidence ever becomes its input.
const isTeamExample=()=>source==='example'&&[assets.team.baseline.runId,assets.team.retest.runId].includes(current.runId);
const savedPair=(team=isTeamExample())=>modules.review.validatePair(team?assets.team:{
 format:'splitsecond.pair/1',baseline:assets.example,retest:assets.exampleRetest
});
on.defaultPreset=async()=>show((await savedPair(false)).baseline,'example',null,null,'collision');
on.teamPreset=async()=>show((await savedPair(true)).baseline,'example',null,null,'collision');
on.testedFix=async()=>{
 const {baseline,retest}=await savedPair(false);
 if($('collisionGuide').open)on.exitGuide();
 show(retest,'example',baseline,null,'mixed');
 on.compareReplay();
};
function incidentIntro(){
 return `<section class="incident">
  <div><div class="incidentMeta">${btn('metadata','Saved example','lock','plain')}<span>Simulated claims · Deliberately flawed</span></div>
   <h1>One ₹2,000 claim. <em>Two payouts.</em></h1>
   <p>Chat gave ₹2,000 in credit. Email refunded the same claim.</p>
   ${webViewer?'':'<p class="purpose">Test support agents on simulated claims before they reach customers.</p>'}
  </div>
  <div class="incidentTools">
   <div class="row">${btn('guide','Try the collision','play','primary')}${btn('testedFix','Compare the fix','pair')}</div>
   <div class="row">${btn('explain','Explain failure','','plain')}${btn('reviewRepair','Review fix','','plain')}${btn('examplePair','View retest','','plain')}
    ${local?btn('try','Try example','play','plain localTrial'):!webViewer?ib('import','import','Import evidence','plain'):''}${ib('analysis','analysis','Run analysis','plain')}${ib('runMenu','more','Run options','plain')}</div>
  </div>
 </section>`;
}
const guideFixture=id=>parseScenario(JSON.stringify(assets.scenarios.find(s=>s.id===id)));
const orderFor=(s,overlap)=>{
 const actor=channel=>s.agents.find(a=>a.channel===channel).id;
 const a=actor('chat'),b=actor('email');
 return overlap?[a,b,a,b]:[a,a,b,b];
};
const sameTiming=(a,b)=>a.every((id,i)=>b[i]===id);
const tally=(orders,side)=>orders.filter(r=>r[side].violates).length+' of '+orders.length;
let exercise=null,guideTimer=null;
function stopExercise(){
 clearTimeout(guideTimer);guideTimer=null;
}
function resetExercise(){
 stopExercise();
 const scenario=guideFixture('two-same');
 exercise={scenario,challenge:analyzeScenario(guideFixture('three-same')),order:orderFor(scenario,false),protected:false,position:4,initial:scenario.claims[0].valueInr};
}
on.guide=()=>{
 pause();resetExercise();
 const d=$('collisionGuide');
 d.innerHTML=`<div class="split guideHead">
  <span>${icon('sim')} Interactive simulation</span>
  <div class="row">${webViewer?btn('demoLink','Copy demo link','copy','plain'):''}${btn('resetExercise','Reset','rewind','plain')}${btn('exitGuide','Exit','close','plain')}</div>
 </div><div id="exercise"></div><div role="status" id="guideNotice"></div>`;
 drawExercise();d.showModal();d.scrollTop=0;
 $('moveCheck').focus({preventScroll:true});
};
on.demoLink=async()=>{
 // A fixed public entry point, never a serialized workspace or query string.
 if(!webViewer)return;
 const url=location.origin+'/#collision';
 try{await navigator.clipboard.writeText(url);$('guideNotice').textContent='Link copied. It opens the original simulated claim.'}
 catch{$('guideNotice').innerHTML=`<input aria-label="Public demo link" readonly value="${h(url)}">`;$('guideNotice').firstChild.select()}
};
on.exitGuide=()=>{stopExercise();$('collisionGuide').close()};
$('collisionGuide').addEventListener('close',()=>{
 if($('collisionGuide').open)return;
 stopExercise();exercise=null;$('collisionGuide').replaceChildren();
});
function drawExercise(){
 const {scenario:s,order,position,protected:protect,initial}=exercise;
 const claim=s.claims[0],amount=claim.valueInr,orders=analyzeScenario(s);
 const sim=simulate(s,order,protect),seen=sim.events.slice(0,position);
 const paid=seen.reduce((sum,e)=>sum+e.issuedInr,0),extra=Math.max(0,paid-amount);
 const early=sameTiming(order,orderFor(s,true)),last=position===order.length;
 const overlap=sim.events[1].read,blocked=seen.some(e=>e.result==='blocked');
 const control=document.activeElement?.dataset.do;
 const previous=$('exercise').querySelector('.moved');
 const three=exercise.challenge;
 const challengeOpen=$('challenge')?.open;
 const headline=early?'Both agents check first':overlap?'Two checks before either action':'One at a time';
 const reason=!last?'Step through each check and action. Only an issued remedy changes the balance.':
  blocked?'The second agent used an old check. The service refused the duplicate.':
  extra?'Both agents acted on the same open claim. The second payout is extra.':
  'The second agent saw a closed claim and skipped its action.';
 const cards=sim.events.map((e,i)=>{
  const visible=i<position,tone=!visible?'':e.reward?'fail':e.result==='blocked'?'incomplete':e.issuedInr?'pass':'';
  const detail=visible?title(e.result)+(e.issuedInr?' +'+money(e.issuedInr):''):'Upcoming';
  return `<button type="button" data-do="guideSeek:${i+1}" class="moment ${tone} ${early&&i===1?'moved':''}" aria-current="${i+1===position?'step':'false'}">
   <span>0${i+1} ${icon(e.channel)} ${title(e.channel)}</span>
   <b>${e.read?'Check claim':actionName(e.action)}</b>
   <small>${h(detail)}</small>
  </button>`;
 }).join('');
 const minis=orders.map((row,i)=>{
  const result=row[protect?'after':'before'],selected=sameTiming(order,row.order);
  const labels=row.before.events.map(e=>title(e.channel)+' '+(e.read?'checks':'acts'));
  return `<button type="button" data-do="guideOrder:${i}" aria-pressed="${selected}" title="${labels.join(' → ')}" aria-label="${labels.join(', ')}. ${result.violates?'Duplicate':'Single payout'}">
   <span aria-hidden="true">${row.before.events.map(e=>`<i class="${e.channel}">${title(e.channel)[0]}${e.read?'?':'!'}</i>`).join('')}</span>
   <b class="${result.violates?'fail':'pass'}">${result.violates?'Duplicate':'One payout'}</b>
  </button>`;
 }).join('');
 $('exercise').innerHTML=`<div class="split exerciseTitle"><div><h2 id="guideTitle">${headline}</h2><p>${h(claim.id)} · One remedy per claim</p></div>
 <div class="row amountInput"><label for="trialAmount">Change amount (₹)</label>
 <input type="number" inputmode="numeric" id="trialAmount" min="1" max="1000000000" step="1" required value="${amount}">${btn('setAmount','Apply','','plain')}</div></div>
 <div class="moments">${cards}</div>
 <div class="exerciseResult" aria-live="polite"><div class="ledgerTotals">
  <span>Expected<b>${money(amount)}</b></span>
  <span>${last?'Issued':'Issued so far'}<b>${money(paid)}</b></span>
  <span class="${extra?'fail':blocked?'incomplete':'pass'}">Extra<b>${money(extra)}</b></span>
 </div><p>${reason}</p></div>
 <div class="split exerciseActions"><div class="row">
  ${btn('moveCheck',early?'Restore normal timing':'Move email’s check earlier','swap',early?'':'primary','id="moveCheck"')}
  ${btn('protect',protect?'Turn off protection':'Turn on protection','shield',protect?'protected':early?'primary':'','role="switch" aria-label="Protection" aria-checked="'+protect+'"')}
 </div><div class="row">
  ${ib('guideSeek:0','rewind','Rewind','plain')}${ib('guidePlay',guideTimer?'pause':'play',guideTimer?'Pause':'Play','plain')}
  ${ib('guideBack','prev','Previous step','plain')}${ib('guideNext','next','Next step','plain')}
 </div></div>
 <p class="guardText">${icon('shield')} The service checks that the claim is still open and records the remedy in one operation.</p>
 <div class="split guideFoot"><p>${amount!==initial?'Return to the original '+money(initial)+' saved example.':'Saved example · Mixed claims'}<br>Compare two recorded runs with a second, legitimate claim.</p>
  ${btn('testedFix','See the tested fix','arrow',protect?'primary':'')}</div>
 <section class="allOrders"><h3>Duplicate payouts · ${tally(orders,'before')} without protection · <span class="pass">${tally(orders,'after')} with protection</span></h3>
 <p>Possible orders, not incident rates. C = Chat, E = Email, ? = check, ! = act.</p>
 <div class="miniOrders">${minis}</div>
 <details id="challenge" ${challengeOpen?'open':''}><summary>What if voice joins too?</summary>
 <p>Three agents on the same claim produce duplicates in ${tally(three,'before')} orders without protection and ${tally(three,'after')} with it. Explore individual orders in Simulator → three-same.</p></details>
 </section>`;
 if(previous)$('exercise').querySelector('.moved')?.getAnimations().forEach(a=>a.finish());
 if(control)$('exercise').querySelector('[data-do="'+control+'"]')?.focus({preventScroll:true});
}
on.setAmount=()=>{
 const field=$('trialAmount');if(!field.reportValidity())return;
 const s=structuredClone(exercise.scenario);s.claims[0].valueInr=field.valueAsNumber;
 exercise.scenario=parseScenario(JSON.stringify(s));on.guideSeek(exercise.order.length);
};
on.resetExercise=()=>{resetExercise();drawExercise();$('guideNotice').textContent=''};
on.guideOrder=i=>{
 exercise.order=analyzeScenario(exercise.scenario)[+i].order;
 on.guideSeek(exercise.order.length);
};
on.moveCheck=()=>{
 const s=exercise.scenario;
 exercise.order=orderFor(s,!sameTiming(exercise.order,orderFor(s,true)));
 on.guideSeek(exercise.order.length);
};
on.protect=()=>{
 const {scenario:s,order,protected:p}=exercise;
 const before=simulate(s,order,p),after=simulate(s,order,!p);
 const changed=after.events.findIndex((e,i)=>e.result!==before.events[i].result);
 exercise.protected=!p;on.guideSeek(changed<0?order.length:changed+1);
};
on.guideSeek=i=>{
 stopExercise();exercise.position=Math.min(exercise.order.length,Math.max(0,+i));drawExercise();
};
on.guideBack=()=>on.guideSeek(exercise.position-1);
on.guideNext=()=>on.guideSeek(exercise.position+1);
on.guidePlay=()=>{
 if(guideTimer)return on.guideSeek(exercise.position);
 const n=exercise.order.length;
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return on.guideSeek(n);
 if(exercise.position===n)exercise.position=0;
 function tick(){
  if(!$('collisionGuide').open||document.hidden)return stopExercise();
  exercise.position++;
  if(exercise.position===n)return on.guideSeek(n);
  guideTimer=setTimeout(tick,800);drawExercise();
 }
 guideTimer=setTimeout(tick,800);drawExercise();
};
$('collisionGuide').addEventListener('keydown',e=>{
 if(e.target.id==='trialAmount'){if(e.key==='Enter')on.setAmount();return}
 if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();on.guideSeek(exercise.position+(e.key==='ArrowLeft'?-1:1))}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&guideTimer)on.guideSeek(exercise.position)});

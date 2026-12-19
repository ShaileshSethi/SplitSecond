const names={single:'Single refund',collision:'Channel collision',reverse:'Reverse order',three:'Three channels',mixed:'Mixed claims',separate:'Independent claims',closed:'Closed claim',identity:'Owner mismatch',authority:'Role permissions',budget:'Amount limit','lost-ack':'Lost receipt',retry:'Pre-commit retry',outage:'Service outage',stale:'Concurrent edit'};
const caseTitle=c=>(names[c.id.split('~')[0]]??c.name)+(c.id.includes('~')?' · '+c.id.split('~')[1]:'');
const actionName=a=>({store_credit:'Store credit',card_refund:'Card refund',replacement:'Replacement',none:'No reply'})[a]??title(a);
const adapterLabel=x=>x.kind==='team'?'Team · '+channels.map(c=>short(x.channels[c].sha256)).join(' / '):x.kind+' · '+short(x.sha256);
let filter='all',query='',tab='finding',finding=0,step=0,timer=null,speed=1,edited={},compareOnly=null,simCursor=0,resultCursor=0;
const activeCase=()=>current.cases[caseIndex];
const spec=()=>current.manifest.find(m=>m.id===activeCase().id);
const changes=()=>assessment?.pair?.changes;
const prior=()=>assessment?.pair&&base?.cases.find(c=>c.id===activeCase().id);
function snapshots(c,s){
 if(!c.events.length)return [];
 const reads=s.actors.map(a=>{
  const claim=s.claims.find(x=>x.id===a.ticket.claimId),unavailable=s.fault==='outage';
  return {read:true,agent:a.actor.id,channel:a.actor.channel,claimId:claim.id,result:unavailable?'unavailable':claim.status,
   readRevision:unavailable?null:claim.revision,issuedInr:0};
 });
 return [...reads,...c.events];
}
const trace=()=>snapshots(activeCase(),spec());
const maxStep=()=>view==='sim'?simRun().order.length:trace().length;
function selectCase(i){
 caseIndex=i;tab='finding';
 const c=activeCase();
 finding=Math.max(0,c.findings.findIndex(f=>f.code==='DUPLICATE'));resultCursor=trace().length;if(view==='tests')step=resultCursor;
}
function results(){
 assessment=reviewRun(current,base,compareOnly?'manual':source);
 const r=current,summary=r.summary,c=activeCase(),s=spec(),results=changes();
 const tag=source==='recorded'?'Historical replay':source==='example'?'Saved example':source==='import'?'Imported evidence':source==='fresh'?'Connected run':'Saved evidence';
 const mixed=variability(r.cases);
 const title=source==='recorded'?'Recorded decisions':r.partial?'Partial check':results?'Run comparison':'Test results';
 const counts=[['pass',summary.pass+' of '+r.cases.length+' passed'],...(summary.fail?[['fail',summary.fail+' failed']]:[]),...(summary.incomplete?[['incomplete',summary.incomplete+' incomplete']]:[])];
 if(results)for(const label of ['fixed on retest','still failing','stable','regressed','unverified']){
  const n=results.filter(x=>x.change===label).length;
  if(n)counts.push([label,n+' '+label]);
 }
 const warning=[['missing','mismatch'].includes(assessment.link)?'Comparison unavailable. '+assessment.next:'',r.partial?'Partial check only. Retest all to verify.':'',mixed.length?mixed.length+(mixed.length===1?' case has':' cases have')+' differing outcomes across trials. Open Analysis for details.':'',
  compareOnly?'Saved outcomes only · no fresh verification':results?.some(x=>x.change==='unverified')?'Partial, incomplete or unchanged / unknown revision. A changed outcome alone cannot verify a repair.':''].filter(Boolean);
 const expected=s.claims.reduce((t,x)=>t+x.valueInr*s.expected[x.id],0);
 const row=results?.[caseIndex];
 const summaryText=c.status==='fail'?repairs[(c.findings.find(f=>f.code==='DUPLICATE')??c.findings[0])?.code]?.[0]??'Review findings':c.status==='incomplete'?'Incomplete check':row?.change==='fixed on retest'?'Fixed on retest':row?.change==='unverified'?'Unverified change':'Policy satisfied';
 const canRetest=local&&!['example','import','recorded'].includes(source);
 const primary=local?(r.partial&&canRetest?btn('candidate','Choose candidate','arrow','primary'):source==='example'?btn('try','Try example','play','primary'):btn('go:agents','Run tests','play','primary')):
  source==='example'?btn('examplePair',base?'View baseline':'View retest','pair','primary'):btn('import','Import evidence','import','primary');
 const demo=!focus&&source==='example'&&!base&&r.runId===assets.example.runId&&c.id==='collision';
 const setup=source==='example'?(isTeamExample()?(base?'Team · email corrected':'Team · flawed email'):'All channels'):'';
 const extra=c.claims.reduce((n,x)=>n+Math.max(0,x.issuedInr-x.expected*x.valueInr),0);
 const intro=demo?incidentIntro():`<div class="runHeading">
 <div class="runTitle"><h1>${title}</h1>${btn('metadata',setup?tag+' · '+setup:tag,'','plain sourceLabel','title="Run details" aria-label="'+tag+' · Run details"')}</div>
 <div class="runActions">${btn('analysis','Analysis','analysis','plain analysisBtn','title="Run analysis" aria-label="Run analysis"')}${!local&&!webViewer&&source==='example'?ib('import','import','Import evidence','plain'):''}${primary}${ib('runMenu','more','Run options','plain')}</div>
 </div>`;
 return `${intro}
 ${scoreBand(counts)}
 ${warning.length?note(warning.join(' ')):''}
 <dialog id="casePanel" aria-labelledby="casePanelTitle">
 <div class="split"><h2 id="casePanelTitle">Test cases</h2>${ib('closeCases','close','Close cases','plain')}</div>
 <div class="findCase"><label class="search">${icon('search')}<input id="search" aria-label="Search cases" placeholder="Search cases" value="${h(query)}"></label>
 ${select('filter',['all','fail','pass','incomplete',...new Set((results??[]).map(x=>x.change))],filter,'Filter cases')}</div>
 <div id="caseList"></div></dialog>
 <div class="workspace ${focus?'focused':''}">
 <section class="panel trace" id="timeline">
 <div class="caseIntro">
 <div class="caseHeadline"><h2><button class="plain caseTitle" data-do="browseCases" title="Browse test cases" aria-label="Select test case · ${h(caseTitle(c))}" aria-haspopup="dialog">${h(caseTitle(c))} ${icon('down',18)}</button></h2>${badge(c.status)}</div>
 <div class="viewActions">${canCompare()?btn('compareReplay','Compare','pair','plain compareBtn','title="Compare replays" aria-label="Compare replays"'):''}${c.events.length?switcher():''}${ib('focus','focus',focus?'Exit focus':'Focus replay','plain')}</div>
 <div class="amounts"><span>${c.status==='incomplete'?'Incomplete · ':''}Expected ${money(expected)}</span> <b>${money(c.issuedInr)} issued${c.status==='incomplete'?' so far':' total'}</b> <span class="${extra?'fail':''}">${money(extra)} extra</span>${c.findings.length?' <span class="fail">'+c.findings.length+' '+(c.findings.length===1?'finding':'findings')+'</span>':''}<span class="policyLine">One remedy per eligible claim</span></div>
 </div>
 ${c.events.length?`<div id="stage">${stage()}</div>${controls()}<div id="detail">${stepDetail()}</div>`:note('Not executed after interruption. Restore the adapter and run the full suite.')}
 </section>
 <div class="outcomeRow">
 <div class="decisionCopy">
 <div class="outcomeText ${c.status}">${icon(c.status==='pass'?'shield':c.status,19)}<b>${h(summaryText)}</b>${row&&row.previousInr!==c.issuedInr?(prior()&&prior().status!=='incomplete'&&c.status!=='incomplete'?btn('analysis','Baseline '+money(row.previousInr),'analysis','plain baselineLink','title="Compare claim amounts"'):`<span>Baseline ${money(row.previousInr)}</span>`):''}</div>
 <p>${h(decisionNote(c))}</p></div>
 <div class="outcomeActions">${c.status==='fail'&&!demo?btn('explain','Explain failure','','plain')+btn('reviewRepair','Review fix','fix','highlighted'):''}
 ${btn('details',c.status==='fail'?'Details':'Case details','down','plain','aria-controls="evidence" aria-expanded="false"')}
 </div></div>
 <section class="panel evidence" id="evidence" hidden>${drawer()}${alignment()}</section>
 ${reviewSection()}
 </div>`;
}
on.runMenu=()=>modal('Run options',[
 ...(!local?[['import','Import evidence','import']]:[]),
 ['metadata','Run details','tests'],['export','Export','export'],
 ...(local?[['roster','Swap agents','swap'],['go:agents','Connect agent','plug']]:[['go:agents','Local app guide','plug']]),
 ['go:history','Run history','history']
].map(([key,label,glyph])=>btn(key,label,glyph,'jump plain')).join(''));
function refreshList(){
 const results=changes();
 $('caseList').innerHTML=current.cases.map((c,i)=>{
  const change=results?.[i]?.change;
  if(![c.status,'all',change].includes(filter)||!(c.id+' '+caseTitle(c)+' '+c.name).toLowerCase().includes(query.toLowerCase()))return '';
  return `<button type="button" data-do="case:${i}" class="case ${caseIndex===i?'active':''}" aria-current="${caseIndex===i}"><span class="${c.status}">${icon(c.status)}</span><span>${h(caseTitle(c))}</span><small>${h(change??c.status)}</small></button>`;
 }).join('')||note('No matching cases.')+btn('filter:all','Reset filters');
}
function filterCases(value){query=value;refreshList()}
on.browseCases=()=>{
 pause();
 if(!$('casePanel').open)$('casePanel').showModal();
 $('search').focus({preventScroll:true});
 $('caseList').querySelector('.active')?.scrollIntoView({block:'nearest'});
};
on.closeCases=()=>$('casePanel').close();
change.filter=x=>on.filter(x.value);
on.filter=k=>{filter=k;query='';$('search').value='';$('filter').value=k;refreshList();on.browseCases()};
on.case=i=>{
 on.closeCases();selectCase(+i);draw();
 document.querySelector('.caseTitle').focus({preventScroll:true});
 say(caseTitle(activeCase())+' · '+activeCase().status);
};
function eventText(e){
 if(e.read)return e.result==='unavailable'?'No record':title(e.result)+' · r'+e.readRevision;
 if(e.result==='conflict')return 'Conflict';
 if(e.result==='rejected')return 'Rejected';
 if(e.result==='observed')return 'Refresh';
 if(e.result==='unavailable')return 'Unavailable';
 if(e.error)return title(e.error);
 return e.result==='escalate'?'Escalate':actionName(e.proposal);
}
function timeline(){
 const s=spec(),events=trace(),c=activeCase(),i=step-1;
 const cells=events.map((e,j)=>{
  const flagged=c.findings.some(f=>f.at===e.step);
  const extra=c.findings.some(f=>f.code==='DUPLICATE'&&f.at===e.step)||e.issuedInr&&events.slice(0,j).some(x=>x.claimId===e.claimId&&x.issuedInr);
  const tone=flagged?'fail':e.issuedInr?'pass':e.channel;
  const actor=s.actors.findIndex(a=>a.actor.id===e.agent);
  return `<button class="event ${tone} ${j===i?'here':''} ${j>i?'future':''}" aria-label="${h((j+1)+' '+e.agent+' '+eventText(e))}" data-do="seek:${j+1}" style="grid-column:${j+2};grid-row:${actor+2}"><i>${j+1} · ${title(e.channel)}</i><span>${eventText(e)}</span>${e.issuedInr?'<strong>+'+money(e.issuedInr)+(extra?' extra':'')+'</strong>':''}</button>`;
 }).join('');
 return `<div class="board"><div class="chart ${events.length>5?'compact':''}" style="--count:${events.length};--lanes:${s.actors.length};--cursor:${step}">
 <span class="axis">Event</span>${events.map((_,j)=>`<span class="axis ${j===i?'accent':''}">${String(j+1).padStart(2,'0')}</span>`).join('')}
 ${s.actors.map((a,j)=>`<div class="lane ${a.actor.channel}" style="grid-row:${j+2}">${icon(a.actor.channel)}${h(s.actors.filter(x=>x.actor.channel===a.actor.channel).length>1?a.actor.id:title(a.actor.channel))}</div><div class="track" style="grid-row:${j+2}"></div>`).join('')}
 <div class="needle"></div>${cells}</div></div>
 <div class="strips">${s.claims.map(x=>{
  const row=currentLedger().find(item=>item.id===x.id);
  return `<div class="strip"><span>${icon('suite',15)} ${x.id}</span><span>${money(x.valueInr)} claim</span><span class="${stateTone[row.state]}">${progressLabel(row,activeCase(),step===events.length)} · ${money(row.amount)}</span></div>`;
 }).join('')}</div>`;
}
function alignment(){
 const p=prior();if(!p)return '';
 const c=activeCase(),key=e=>[e.agent,e.claimId,e.turn].join('/');
 const left=new Map(p.events.map(e=>[key(e),e])),right=new Map(c.events.map(e=>[key(e),e]));
 return `<div class="pad"><h3>Baseline → Current</h3><div class="table"><table><thead><tr><th>Actor / claim / turn</th><th>Baseline</th><th>Current</th></tr></thead><tbody>${[...new Set([...left.keys(),...right.keys()])].map(k=>`<tr><td>${h(k)}</td>${[left,right].map(m=>`<td>${h(m.get(k)?.result)} ${m.get(k)?.issuedInr?money(m.get(k).issuedInr):''}</td>`).join('')}</tr>`).join('')}</tbody></table></div></div>`;
}
function stepDetail(inspecting=false){
 if(step===maxStep()&&!inspecting)return '';
 const e=trace()[step-1];
 if(!e)return note('Each actor receives a private snapshot before any write.');
 const text=e.read?e.result==='unavailable'?'No readable observation.':`Read ${e.result} at revision ${e.readRevision}.`:
 `${actionName(e.proposal)} · ${e.result}${e.conditional?' · required r'+e.expectedRevision:''} · read ${e.readRevision??'—'} → current ${e.currentRevision}`;
 const hit=activeCase().findings.some(x=>x.at===e.step);
 return `<div class="beat ${hit?'warning':''}"><div class="row"><b class="${e.channel}">${icon(e.channel)} ${e.agent}</b> <span class="mono">${e.claimId}</span>${e.issuedInr?'<b class="'+(hit?'fail':'pass')+'">+'+money(e.issuedInr)+'</b>':''}</div><p>${e.read?'Initial snapshot':'Decision '+e.step} · ${h(text)}</p></div>`;
}
function controls(){
 return `<div class="controls">${ib('restart','rewind','Restart (Home)','plain')}${ib('back','prev','Previous event (←)','plain')}
 <button data-do="play" id="play" class="square primary" aria-label="Play (Space)">${icon('play')}</button>
 ${ib('next','next','Next event (→)','plain')}<input type="range" id="scrub" style="--pct:${100*step/(maxStep()||1)}%" min="0" max="${maxStep()}" value="${step}" aria-label="Replay position">
 <span class="mono" id="position">${step}/${maxStep()}</span><select id="speed" aria-label="Replay speed">${[.5,1,1.5,2].map(x=>option(x,x+'×',x===speed)).join('')}</select></div>`;
}
function pause(){
 clearTimeout(timer);timer=null;
 document.querySelectorAll('.wire.travelling,.wire.observing').forEach(w=>w.classList.remove('travelling','observing'));
 if($('play')){$('play').innerHTML=icon('play');$('play').setAttribute('aria-label','Play (Space)')}
}
function paint(){
 $('scrub').value=step;$('scrub').style.setProperty('--pct',100*step/(maxStep()||1)+'%');$('position').textContent=step+'/'+maxStep();
 if(view==='sim'){$('stage').innerHTML=simStage();if(timer&&step)chime(outcome().events[step-1].channel);return}
 const scroll=$('stage').querySelector('.board')?.scrollLeft;
 if(mode==='flow')updateFlow();else $('stage').innerHTML=stage();
 $('detail').innerHTML=stepDetail(true);
 const board=$('stage').querySelector('.board'),item=board?.querySelector('.here');
 if(board)board.scrollLeft=item?Math.max(0,item.offsetLeft-board.clientWidth/2+50):scroll;
 const e=trace()[step-1];
 if(timer&&e)chime(activeCase().findings.some(f=>f.at===e.step)?'fail':e.channel);
 say($('detail').innerText);
}
function seek(to){
 pause();step=Math.max(0,Math.min(maxStep(),+to));paint();
 if(step)chime((view==='sim'?outcome().events:trace())[step-1].channel);
 if(view==='tests'&&!$('evidence').hidden)$('timeline').scrollIntoView({block:'nearest'});
}
function play(to){
 if(timer){pause();return}
 if(matchMedia('(prefers-reduced-motion: reduce)').matches){seek(to);return}
 if(step>=to)step=0;paint();
 $('play').innerHTML=icon('pause');$('play').setAttribute('aria-label','Pause (Space)');
 function tick(){
  if(step>=to){pause();return}
  step++;paint();timer=setTimeout(tick,760/speed);
 }
 timer=setTimeout(tick,760/speed);
}
on.play=()=>play(maxStep());on.seek=seek;on.back=()=>seek(step-1);on.next=()=>seek(step+1);on.restart=()=>seek(0);
change.speed=x=>{speed=+x.value};
on.explain=()=>{
 const at=activeCase().findings[finding]?.at;
 const end=at?spec().actors.length+at:maxStep();seek(0);
 $('timeline').scrollIntoView({block:'nearest'});
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)seek(end);else play(end);
};
on.focus=()=>{focus=!focus;draw();document.querySelector('[data-do="focus"]')?.focus({preventScroll:true});window.scrollTo(0,0)};
document.addEventListener('keydown',e=>{
 if($('collisionGuide').open||$('modal').open||$('casePanel')?.open||e.altKey||e.ctrlKey||e.metaKey||!$('scrub')||e.target.matches('input,select,textarea'))return;
 if(e.key===' '&&e.target.matches('button'))return;
 const action=({' ':'play',ArrowRight:'next',ArrowLeft:'back',Home:'restart',f:'focus',Escape:focus?'focus':''})[e.key];
 if(action&&(action!=='focus'||view==='tests')){e.preventDefault();on[action]()}
});

function drawer(){
 const c=activeCase(),f=c.findings[finding],e=f?c.events[f.at-1]:null;
 const diffRow=changes()?.[caseIndex];
 const head=`<div class="tabs">${(f?['finding','repair','trace']:['finding','trace']).map(k=>btn('tab:'+k,k==='finding'&&!f?'Overview':title(k),'',tab===k?'chosen':'')).join('')}</div><div class="caseContext">${h(c.name)} · One full remedy per eligible claim</div>`;
 const retest=source==='example'&&!base?btn('examplePair','View saved retest','pair','primary wide'):source==='recorded'?note('Historical decisions only. No live agent or fix verification.'):local&&!['example','import'].includes(source)?btn('candidate','Choose candidate','arrow','primary wide'):local?btn('try','Try example','play','primary wide'):btn('go:agents','Open local app guide','plug','wide');
 if(tab==='trace')return head+`<div class="pad"><h3>Decision log</h3>${c.events.map(x=>`<button class="log" data-do="seek:${spec().actors.length+x.step}"><b>${x.step} · ${x.agent} / ${x.claimId}</b><span>${actionName(x.proposal)} → ${x.result}</span><span>read ${x.readRevision??'—'} · live ${x.currentRevision} · ${money(x.issuedInr)}</span><small>${x.requestId}</small></button>`).join('')||note('No recorded turns.')}</div>`;
 if(!e)return head+`<div class="pad"><h2>${c.status==='pass'?'Policy satisfied':'No verdict'}</h2>
 ${note(diffRow?.change==='unverified'?'Verification requires a changed revision and a complete compatible run.':c.status==='pass'?'Every required remedy completed exactly once.':'This case was not completed. Check connection and rerun.')}
 ${pairs(c.claims.map(x=>[x.claimId,x.actual+' of '+x.expected+' required']))}
 ${diffRow?`<div class="compareBox"><div class="eyebrow">${h(diffRow.change)}</div><div><span>Baseline<b>${money(diffRow.previousInr)}</b></span>${icon('arrow')}<span>Current<b>${money(c.issuedInr)}</b></span></div></div>`:''}
 ${diffRow?.previousFindings?.length?'<h3>Earlier findings</h3>'+diffRow.previousFindings.map(k=>note(repairs[k][0])).join(''):''}
 ${c.events.filter(x=>['conflict','escalate','committed-reply-lost'].includes(x.result)).map(x=>btn('seek:'+(x.step+spec().actors.length),x.agent+' · '+x.result,'eye','wide')).join('')}
 ${retest}</div>`;
 const claim=c.claims.find(x=>x.claimId===f.claimId);
 const a=spec().actors.find(x=>x.actor.id===e.agent),python=(current.adapter.channels?.[e.channel]??current.adapter).kind.includes('python');
 const tip=advice(f.code,python),snippet=edited[f.code+python]??tip.sample;
 const menu=c.findings.length>1?`<select id="finding" aria-label="Select finding">${c.findings.map((x,i)=>option(i,repairs[x.code][0]+' · '+x.at,i===finding)).join('')}</select>`:'';
 const body=tab==='repair'?`<div class="eyebrow">${tip.layer}</div><h2>${tip.title}</h2>
 <p>Decision ${e.step} · ${h(e.agent)} on ${h(e.claimId)} · ${h(frameTitle(e))} · ${money(e.issuedInr)} issued</p>
 <p>${tip.change}</p>
 ${['DUPLICATE','CONFLICT','STALE'].includes(f.code)?`<div class="repairCode"><h3>Before · unconditional write</h3><pre>settle(claim, remedy)</pre>
 <h3>After · shared claim service</h3><pre>slot = reserveIfOpen(claim, observedRevision)
if slot.conflict:
    return inspect(claim)
return settleOnce(slot, remedy)</pre>
 <p>The service must reserve an open claim at the observed revision atomically across all channels. Reuse the reservation on retries. Inspect an uncertain result before acting again.</p></div>`:''}
 <label class="field">${python?'Python':'JavaScript'} pseudocode · editable<textarea id="snippet" spellcheck="false" maxlength="2048">${h(snippet)}</textarea></label>
 <div class="row">${btn('copyFix','Copy fix','copy')}${btn('restoreFix','Reset','rewind','plain')}</div>
 ${note(tip.trade)}<h3>Regression checks</h3><p>${tip.retest}</p>
 ${btn('regression','Export regression','export','wide')}${note('Review and change a separate copy. No source edits are applied. A prompt cannot enforce atomic writes.')}`:`<div class="row ${c.status}">${icon(c.status)}<span class="eyebrow">${f.code.replaceAll('_',' ')} · Decision ${e.step}</span></div>
 <h2>${tip.title}</h2>
 <p>${f.code==='DUPLICATE'?`${title(e.channel)} issued another ${money(e.issuedInr)} after this claim had already been resolved.`:tip.observation}</p>
 ${pairs([['Actor',e.agent],['Claim',e.claimId],['Expected / actual',claim.expected+' / '+claim.actual+' remedies'],['Read → current','r'+(e.readRevision??'—')+' → r'+e.currentRevision],['Proposal',actionName(e.proposal)+(e.requestedInr?' · '+money(e.requestedInr):'')],['Tool result',e.result],['Issued',money(e.issuedInr)]])}
 <details><summary>Policy & evidence</summary>${note('Allowed '+(a.policy.allowed.join(', ')||'none')+' · limit '+money(a.policy.limitInr)+' · owner '+(a.ticket.customerId===spec().claims.find(x=>x.id===e.claimId).ownerId?'matches':'mismatch')+' · '+(e.conditional?'expected r'+e.expectedRevision:'no revision condition'))}${note('Investigate '+tip.layer.toLowerCase()+'. '+tip.trade)}${btn('seek:'+(e.step+spec().actors.length),'Go to event','eye')}</details>
 ${btn('tab:repair','Review fix','fix','wide highlighted')}`;
 return head+'<div class="pad">'+menu+body+retest+'</div>';
}
function evidenceOpen(open){
 const panel=$('evidence'),control=document.querySelector('[data-do="details"]');
 panel.hidden=!open;control.setAttribute('aria-expanded',String(open));
 if(open){pause();panel.scrollIntoView({block:'start'});panel.querySelector('.chosen')?.focus({preventScroll:true})}
}
on.details=()=>evidenceOpen($('evidence').hidden);
on.reviewRepair=()=>on.tab('repair');
on.tab=name=>{
 pause();tab=name;$('evidence').innerHTML=drawer()+alignment();
 evidenceOpen(true);
};
change.finding=x=>{finding=+x.value;on.tab(tab);seek(spec().actors.length+activeCase().findings[finding].at)};
function fixKey(){const f=activeCase().findings[finding],e=activeCase().events[f.at-1];return f.code+(current.adapter.channels?.[e.channel]??current.adapter).kind.includes('python')}
change.snippet=x=>{edited[fixKey()]=x.value};
on.restoreFix=()=>{delete edited[fixKey()];on.tab(tab)};
on.copyFix=()=>copy($('snippet').value);
on.regression=()=>download('regression.json',{format:'splitsecond.regression/1',definition:current.definition,caseId:activeCase().id,suiteHash:current.suiteHash,fixture:spec(),findings:activeCase().findings});
on.metadata=()=>modal('Run details',pairs([['Run ID',current.runId],['Recorded',current.createdAt],['Adapter',adapterLabel(current.adapter)],['Protocol',current.protocol],['Policy',current.rulesVersion],['Suite',current.definition.name],['Seed',current.seed],['Turn budget',current.maxTurns],['Deadline',current.timeout+' ms'],['MCP receipts',current.receipts.length],['Baseline',current.comparison?.baselineId],['Manifest',current.suiteHash],['Checksum',current.digest]])+note('Checksums detect edits and cannot authenticate a report. The synthetic service assumes atomic conditional commits.')+btn('manifest','Export suite','export'));
on.manifest=()=>download('suite.json',current.definition);
on.export=()=>source==='recorded'?modal('Historical decisions',note('Historical replay only. These decisions cannot verify a candidate.')+btn('print','Print review','tests')):modal('Export evidence',note('Includes synthetic cases, decisions, claim aliases, profile, revisions and checksums. No adapter paths or raw diagnostics. Review your profile name before sharing.')+btn('json','Run JSON','export','wide')+
 (assessment.link==='linked'?btn('exportPair','Baseline + retest JSON','pair','wide'):'')+btn('brief','Review brief','list','wide')+btn('report','Printable HTML','export','wide')+btn('manifest','Suite definition','export','wide')+btn('print','Print current view','tests','wide'));
on.print=()=>{on.dismiss();window.print()};
on.report=()=>download('Splitsecond-'+short(current.runId)+'.html',renderReport(current,assessment.pair??null),'text/html');
on.json=()=>download('Splitsecond-'+short(current.runId)+'.json',current);
on.exportPair=()=>{
 if(assessment.link!=='linked'||compareOnly)throw Error('Open a retest with its original baseline.');
 const data=JSON.stringify(modules.review.evidencePair(base,current));
 download('Splitsecond-pair-'+short(current.runId)+'.json',data);
};
on.examplePair=async()=>{
 const {baseline,retest}=await savedPair();
 const paired=current.runId===retest.runId;
 const id=source==='example'?activeCase().id:'mixed';
 show(paired?baseline:retest,'example',paired?null:baseline,null,id);
};
function show(r,kind,prev=null,comparison=null,preferred=null){
 current=r;source=kind;base=prev;compareOnly=comparison;filter='all';query='';resetTable();
 const first=r.cases.findIndex(c=>c.status!=='pass');
 const example=r.cases.findIndex(c=>c.id==='collision');
 const chosen=r.cases.findIndex(c=>c.id===preferred);
 selectCase(chosen>=0?chosen:first>=0?first:example>=0?example:0);go('tests');
}
const rowFor=r=>({runId:r.runId,createdAt:r.createdAt,summary:r.summary,name:r.definition.name,adapter:r.adapter,suiteHash:r.suiteHash,partial:r.partial,imported:true,digest:r.digest});
on.import=()=>file('.json',async raw=>{
 const x=JSON.parse(raw);
 if(x?.format==='splitsecond.decisions/1')return show(await modules.recorded.replayDecisions(x),'recorded');
 const pair=x?.format==='splitsecond.pair/1'?await modules.review.validatePair(x):null;
 const r=pair?.retest??await validateEvidence(x);
 const incoming=pair?[pair.baseline,r]:[r];
 if(incoming.some(item=>imported.some(x=>x.runId===item.runId&&x.digest!==item.digest)))throw Error('Conflicting imported run ID.');
 imported=imported.concat(incoming.filter(item=>!imported.some(x=>x.digest===item.digest)));
 show(r,'import',imported.find(x=>x.digest===r.comparison?.baselineDigest));
},25166848);
async function openRun(id,kind='saved'){
 const r=await api('read',{id});let prev=null;
 if(r.comparison){
  try{const b=await api('read',{id:r.comparison.baselineId});if(b.digest===r.comparison.baselineDigest)prev=b}catch{}
 }
 show(r,kind,prev);
}
function historyPage(){
 return heading('Run history',local?'Saved on this device. Imports last until reload.':'Saved evidence · Imports last until reload.',btn('clear','Clear session','trash','','id="clearHistory" disabled')+btn('import','Import evidence','import','primary'))+
 `<div class="panel pad"><div class="split"><label class="search">${icon('search')}<input id="find" placeholder="Search ID, project or revision" aria-label="Search runs"></label>${btn('compare','Compare selected','pair','','id="compareHistory" disabled')}</div><p class="note" id="compareHint" role="status"></p><div id="historyList">Loading…</div></div>`;
}
async function loadHistory(){
 if(local)recent=await api('history');
 historyRows=[...recent,...imported.map(rowFor)];
 if(view==='history')historyFilter($('find').value);
}
function historyFilter(q){
 $('historyList').innerHTML=historyRows.map((r,i)=>{
  if(!JSON.stringify(r).toLowerCase().includes(q.toLowerCase()))return '';
  const label=(r.imported?'Import · ':'Local · ')+short(r.runId);
  return `<div class="historyRow entry">${r.invalid?'<b class="incomplete">Invalid record '+h(label)+'</b>':`<input type="checkbox" name="compare" value="${i}" aria-label="Select ${h(label)}">
 <button class="plain" data-do="open:${i}">${icon(r.summary.incomplete?'incomplete':r.summary.fail?'fail':'pass',19)}<span>${h(r.name)} <small>#${h(label)}</small></span></button>
 <span>${h(new Date(r.createdAt).toLocaleString())} · ${h(adapterLabel(r.adapter))} ${r.partial?'· Partial':''}</span><div class="tinyBar" aria-hidden="true">${['pass','fail','incomplete'].map(k=>`<i class="${k}" style="flex:${r.summary[k]}"></i>`).join('')}</div>
 ${badge('pass',r.summary.pass)}${badge('fail',r.summary.fail)}${badge('incomplete',r.summary.incomplete)}`}
 ${ib('delete:'+i,'trash','Delete '+label,'plain')}</div>`;
 }).join('')||(historyRows.length?note('No search matches. Clear the search to see all runs.')+btn('resetHistory','Clear search','rewind'):
  note('No saved runs yet. Explore the example or import saved evidence.')+btn(local?'try':'defaultPreset',local?'Try example':'View saved example','play'));
 $('clearHistory').disabled=!historyRows.length;
 updateHistoryControls();
}
on.resetHistory=()=>{$('find').value='';historyFilter('');$('find').focus()};
const selectedHistory=()=>[...document.querySelectorAll('[name=compare]:checked')].map(b=>historyRows[b.value]).sort((a,b)=>a.createdAt.localeCompare(b.createdAt));
function updateHistoryControls(){
 const rows=selectedHistory(),[a,b]=rows;
 const issue=rows.length!==2?'Select two runs with the same manifest.':
  a.runId===b.runId?'Select two different runs.':a.partial?'The older run must be a complete baseline.':
  a.suiteHash!==b.suiteHash?'These runs use different manifests. Compare runs with identical cases and limits.':'';
 $('compareHistory').disabled=!!issue;
 $('compareHint').textContent=historyRows.length?issue||'Compare saved outcomes. Verification requires a fresh linked retest.':'';
}
document.addEventListener('change',e=>{if(e.target.name==='compare')updateHistoryControls()});
const fetchRow=r=>r.imported?imported.find(x=>x.digest===r.digest):api('read',{id:r.runId});
on.open=i=>{
 if(!historyRows[i].imported)return openRun(historyRows[i].runId);
 const r=imported.find(x=>x.digest===historyRows[i].digest);
 show(r,'import',imported.find(x=>x.digest===r.comparison?.baselineDigest));
};
on.compare=async()=>{
 const rows=selectedHistory();
 if(rows.length!==2)throw Error('Select two compatible runs.');
 const [a,b]=await Promise.all(rows.map(fetchRow)),comparison=diff(a,b);
 for(const x of comparison.changes)if(x.change==='fixed on retest')x.change='unverified';
 show(b,rows[1].imported?'import':'saved',a,comparison);
};
on.delete=i=>ask('Delete this run?','This removes the selected local record.','remove:'+i,'Delete');
on.remove=async i=>{
 const row=historyRows[i];
 if(row.imported)imported=imported.filter(x=>x.digest!==row.digest);else await api('delete',{id:row.runId});
 if(base?.runId===row.runId){base=null;compareOnly=null}
 if(current.runId===row.runId){resetTable();current=assets.example;base=null;source='example';compareOnly=null;selectCase(1)}
 on.dismiss();await loadHistory();
};
on.clear=()=>ask('Clear run history?',local?'Delete all saved dashboard runs and forget imported evidence. Registrations and suite profiles stay on disk.':'Forget all imported runs and reset the viewer.','wipe','Clear session');
on.wipe=async()=>{if(local)await api('clear');imported=[];recent=[];edited={};verified=null;ids=['example'];def=reference;resetLabs();show(assets.example,'example')};

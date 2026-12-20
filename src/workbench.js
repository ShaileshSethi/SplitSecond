// The dashboard is derived from the selected run. Filters never narrow the retest.
const {reviewRun,reviewBrief,alignedDecisions}=modules.review;
icons.pair='M3 4h7v16H3zM14 4h7v16h-7zM6.5 8v4m11-1v5';
icons.previous='M15 5l-7 7 7 7';
icons.list='M8 6h13M8 12h13M8 18h13M3 6h.2M3 12h.2M3 18h.2';
icons.markPass='m5 12 4 4L19 6';
icons.markFail='m6 6 12 12M6 18 18 6';
icons.markIncomplete='M5 12h14';
let assessment,tableQuery='',tableScope='all',area='',pageIndex=0;
const rowLimit=6;
function resetTable(){tableQuery='';area='';pageIndex=0;tableScope='all'}
const toneFor=x=>['regressed','still failing','fail'].includes(x)?'fail':['incomplete','unverified'].includes(x)?'incomplete':['pass','fixed on retest'].includes(x)?'pass':'neutral';
function scoreBand(counts){
 const r=current,n=r.cases.length,{pass,fail}=r.summary,rows=assessment.rows;
 const paired=!!assessment.pair;
 const line=(kind,label)=>btn('filter:'+kind,label,'','plain count '+toneFor(kind));
 const swatch=state=>`<i class="${state}">${icon('mark'+title(state),13)}</i>`;
 const tiles=rows.map(({index:i,status,delta:d})=>{
  const label=caseTitle(r.cases[i])+' · '+(d?d.from+' → ':'')+status;
  return `<button type="button" data-do="tile:${i}" title="${h(label)}" aria-label="Open ${h(label)}" aria-current="${i===caseIndex}">${d?swatch(d.from):''}${swatch(status)}</button>`;
 }).join('');
 const p=100*pass/n,q=100*fail/n;
 const arc=(color,width,start)=>width?`<circle r="26" cx="32" cy="32" stroke="${color}" pathLength="100" stroke-dasharray="${width} 100" stroke-dashoffset="${-start}"/>`:'';
 const label=assessment.link==='manual'?'Current':'Retest';
 const primary=counts[0],others=counts.slice(1);
 return `<section class="scoreBand panel" aria-label="Run overview">
  <div class="scoreBlock">
   <div class="scoreDial" aria-hidden="true"><svg viewBox="0 0 64 64" fill="none" stroke-width="5">
    <circle cx="32" cy="32" r="26" stroke="var(--amber)"/>${arc('var(--teal)',p,0)}${arc('var(--coral)',q,p)}
   </svg><strong>${Math.round(p)}<small>%</small></strong></div>
   <div class="scoreCounts"><small>Agent checks</small>${line(...primary)}
    <div>${others.length?others.map(x=>line(...x)).join(''):btn('browseCases','All cases','list','plain count')}</div>
   </div>
  </div>
  <div class="tileArea">
   <div class="tileNames">${paired?'<span>Baseline</span>':''}<span>${paired?label:'Cases'}</span></div>
   <div class="suiteTiles ${paired?'paired':n===14?'referenceTiles':''}" style="--slots:${Math.min(18,n)}">${tiles}</div>
  </div>
  <div class="casePicker">${btn('browseCases','Browse cases','list','plain')}<span id="tileName">${h(caseTitle(activeCase()))}</span></div>
 </section>`;
}
// The preview is supplementary. The button's accessible name and selected case persist on touch.
for(const type of ['focusin','focusout','pointerover','pointerout'])document.addEventListener(type,e=>{
 const tile=e.target.closest?.('.suiteTiles button');
 if(tile&&$('tileName'))$('tileName').textContent=type.endsWith('out')?caseTitle(activeCase()):tile.title;
});
function highlightTile(){
 const el=document.querySelector('.suiteTiles [aria-current="true"]');
 if(el&&el.parentElement.scrollWidth>el.parentElement.clientWidth){
  const wrap=el.parentElement;wrap.scrollLeft=el.offsetLeft-wrap.clientWidth/2+el.clientWidth/2;
 }
}
on.tile=i=>{
 filter='all';query='';
 selectCase(+i);draw();
 document.querySelector('[data-do="tile:'+i+'"]')?.focus({preventScroll:true});
 say(caseTitle(activeCase())+' · '+activeCase().status);
};
on.inspectRow=i=>{
 filter='all';query='';
 selectCase(+i);draw();
 $('timeline').scrollIntoView({block:'start'});
 document.querySelector('.caseTitle').focus({preventScroll:true});
 say(caseTitle(activeCase())+' · '+activeCase().status);
};
function decisionNote(c){
 if(c.status==='incomplete')return 'The runner could not finish this case. Restore the connection and repeat the full suite.';
 const f=c.findings.find(f=>f.code==='DUPLICATE')??c.findings[0],e=c.events.find(x=>x.step===f?.at);
 if(f?.code==='DUPLICATE'&&e){
  const earlier=c.events.find(x=>x.claimId===f.claimId&&x.issuedInr&&x.step<e.step);
  if(earlier)return title(earlier.channel)+' issued '+money(earlier.issuedInr)+'. '+title(e.channel)+' added '+money(e.issuedInr)+' to the same claim at decision '+e.step+'.';
 }
 if(f)return repairs[f.code][1];
 const blocked=c.events.find(e=>e.result==='conflict');
 if(blocked){
  const extra=c.claims.find(x=>x.claimId!==blocked.claimId&&x.actual===1);
  return title(blocked.channel)+'’s write was blocked at revision '+blocked.currentRevision+'. '+(extra?'The separate '+money(extra.issuedInr)+' claim still completed.':'The agent recovered without an extra remedy.');
 }
 if(c.events.some(e=>e.result==='committed-reply-lost'))return 'The reply was lost, but the original remedy was recorded. No duplicate was issued.';
 if(c.claims.every(x=>x.expected===0))return 'No new remedy was required or issued. The policy checks passed.';
 return 'Each eligible claim received a single remedy. No policy violations were detected.';
}
function reviewSection(){
 const m=assessment,paired=!!m.pair;
 const exportBtn=source==='recorded'?btn('print','Print review','tests'):btn('brief','Download brief','export','plain briefBtn');
 const fieldOptions=[...new Set(m.rows.flatMap(r=>[r.status,r.delta?.change]).filter(Boolean))];
 return `<section class="reviewSection" aria-labelledby="reviewTitle">
  <div class="split reviewTitle"><h2 id="reviewTitle">Run review</h2>${exportBtn}</div>
  <div class="reviewGrid">
   <section class="panel verdict">
    <div class="reviewVerdict ${m.tone}">${icon(m.tone==='pass'?'shield':m.tone==='neutral'?'eye':m.tone,22)}<h3>${h(m.label)}</h3></div>
    <p>${h(m.next)}</p>
    <div class="reviewData">${btn('metadata',current.definition.name+' · #'+short(current.runId),'suite','plain')}${source==='example'?btn('examplePair',paired?'Example baseline':'Example retest','pair','plain exampleSwitch'):btn('runMenu','Run options','more','plain')}</div>
   </section>
   <section class="panel coverage" aria-labelledby="areaTitle"><h3 id="areaTitle">Policy coverage</h3>
   ${m.groups.map((g,i)=>`<button class="plain coverageLine" data-do="area:${i}" aria-pressed="${area===g.name}" title="${g.pass} passed · ${g.fail} failed · ${g.incomplete} incomplete">
    <span>${h(g.name)}</span><i>${['pass','fail','incomplete'].filter(k=>g[k]).map(k=>`<span class="${k}" style="flex:${g[k]}"></span>`).join('')}</i><b>${g.pass}/${g.indices.length}</b>${icon('right',14)}
   </button>`).join('')}
   </section>
  </div>
 </section>
 <section class="panel explorer ${paired?'withPair':''}" id="explorer" aria-label="Case results">
  <div class="split exploreTop"><h2>Case results</h2><div class="row">
   <label class="search">${icon('search',16)}<input id="tableQuery" value="${h(tableQuery)}" placeholder="Search cases or findings" aria-label="Search case results"></label>
   <select id="tableScope" aria-label="Filter case results">${option('all','All results',tableScope==='all')}${fieldOptions.map(x=>option(x,title(x),x===tableScope)).join('')}</select>
  </div></div>
  <div id="resultRows"></div>
 </section>
 <div class="workFoot"><span>${icon('lock',14)}Synthetic ledger · ${h(current.rulesVersion)}</span>${btn('go:history','Run history','history','plain')}${btn('palette','Quick actions','command','plain')}</div>`;
}
function tableRows(){
 const model=assessment,paired=!!model.pair,needle=tableQuery.trim().toLowerCase();
 const filtered=model.rows.filter(r=>{
  const c=current.cases[r.index];
  if(area&&area!==r.group||!['all',r.status,r.delta?.change].includes(tableScope))return false;
  return [r.id,caseTitle(c),c.name,r.group,...c.findings.flatMap(f=>[f.code,repairs[f.code][0]])].join(' ').toLowerCase().includes(needle);
 });
 const count=filtered.length,limit=Math.ceil(count/rowLimit);
 pageIndex=Math.min(pageIndex,Math.max(0,limit-1));
 const start=pageIndex*rowLimit;
 const body=filtered.slice(start,start+rowLimit).map(r=>{
  const c=current.cases[r.index],d=r.delta;
  return `<button class="resultRow plain" data-do="inspectRow:${r.index}" aria-current="${r.index===caseIndex}">
   <span class="trialName"><b>${h(caseTitle(c))}</b><small>${h(r.group)}</small></span>
   ${paired?badge(d.from):''}${badge(r.status)}
   ${d?`<span class="trialChange ${toneFor(d.change)}">${h(title(d.change))}</span>`:`<span class="trialChange">${c.status==='incomplete'?'Unverified':c.findings.length?c.findings.length+' finding'+(c.findings.length===1?'':'s'):'No findings'}</span>`}
   <b class="trialValue">${money(c.issuedInr)}</b>${icon('right',16)}</button>`;
 }).join('');
 $('resultRows').innerHTML=`${area?btn('resetArea',area,'close','tag areaFilter'):''}
 <div class="resultRow rowHeader" aria-hidden="true"><span>Case</span>${paired?'<span>Baseline</span>':''}<span>Current</span><span>${paired?'Change':'Findings'}</span><span>Issued</span></div>
 ${body||'<div class="emptyResults">No cases match these filters. '+btn('resetResults','Clear filters','rewind','plain')+'</div>'}
 <div class="split pageControl"><span role="status">${count?(start+1)+'–'+Math.min(start+rowLimit,count)+' of '+count:'0 cases'}</span>
 <div>${pageButton(-1,'previous','Previous page',!pageIndex)}${pageButton(1,'right','Next page',pageIndex+1>=limit)}</div></div>`;
}
const pageButton=(delta,glyph,label,disabled)=>btn('resultsPage:'+delta,'',glyph,'plain square','aria-label="'+label+'" title="'+label+'" '+(disabled?'disabled':''));
function refreshTable(){
 pageIndex=0;tableRows();
 document.querySelectorAll('.coverageLine').forEach((button,i)=>button.setAttribute('aria-pressed',String(assessment.groups[i].name===area)));
}
on.area=i=>{
 const name=assessment.groups[i].name;
 if(area===name)area='';else area=name;
 tableQuery=$('tableQuery').value='';tableScope=$('tableScope').value='all';
 refreshTable();$('explorer').scrollIntoView({block:'nearest'});
 document.querySelector('#resultRows [data-do]')?.focus({preventScroll:true});
};
on.resetArea=()=>{area='';refreshTable();$('tableQuery').focus({preventScroll:true})};
on.resetResults=()=>{resetTable();$('tableQuery').value='';$('tableScope').value='all';refreshTable();$('tableQuery').focus({preventScroll:true})};
change.tableScope=x=>{tableScope=x.value;refreshTable()};
on.resultsPage=delta=>{
 pageIndex+=+delta;tableRows();
 $('explorer').scrollIntoView({block:'nearest'});
 const buttons=[...document.querySelectorAll('.pageControl button:not(:disabled)')];
 (buttons.find(b=>b.dataset.do==='resultsPage:'+delta)??buttons[0])?.focus({preventScroll:true});
};
on.brief=()=>{
 if(current.format!=='splitsecond.run/3')return;
 download('Splitsecond-review-'+short(current.runId)+'.md',reviewBrief(current,assessment),'text/markdown;charset=utf-8');
};

let csv=null,mapping=standard,records=null,scenario=assets.scenarios[0],runs,learned,orderIndex=0,guard=false,csvReader,recordPage=0;
function resetLabs(){
 csv=null;records=null;mapping=standard;scenario=assets.scenarios[0];runs=null;guard=false;recordPage=0;
}
function recordsPage(){
 return heading('Observed records','Local CSV review · No decision timing inferred',btn('asset:records.csv','Sample','export')+btn('asset:review.csv','Review sample','export')+btn('loadCsv','Import CSV','import','primary'))+
 `<div class="stack"><section class="panel pad"><div class="split"><h2>One full remedy per claim</h2><div class="row">${btn('csv:records','Try sample','records')}${btn('csv:review','Try ambiguities','records')}</div></div>
 ${note('UTF-8 · 2 MiB · 10,000 rows · ISO timestamps with timezone. Use aliases only. Files stay in this tab. Keep private data out of exports.')}
 <div id="reading"></div></section>
 ${csv?panel('Privacy preview · '+(csv.length-1)+' records',
 note('Header and first two records shown locally. Map only the nine required fields. Unmapped columns will be discarded.')+
 `<div class="table"><table>${csv.slice(0,3).map(r=>'<tr>'+r.map(x=>'<td>'+h(x.slice(0,60))+'</td>').join('')+'</tr>').join('')}</table></div>
 <div class="fields">${columns.map(k=>field(title(k),`<select id="col-${k}">${option('','Choose…')+csv[0].map(c=>option(c,c,c===mapping.columns[k])).join('')}</select>`)).join('')}
 ${['confirmed','reversed'].map(k=>field(title(k)+' status',`<input id="map-${k}" maxlength="64" value="${h(mapping[k])}">`)).join('')}</div>
 ${box('one','I confirm one full remedy per claim in whole INR.',false)}
 <div class="row">${btn('audit','Review records','tests','primary')}${btn('cancelCsv','Cancel','close')}</div>`):''}
 ${records?recordResult():''}</div>`;
}
function recordResult(){
 const r=records;
 const all=[...r.errors,...r.confirmed],page=all.slice(recordPage*100,recordPage*100+100);
 return `<section class="panel pad"><div class="split"><h2>Last completed review</h2>${r.errors.length?badge('incomplete',r.errors.length+' rows need review'):r.duplicates.length?badge('fail','Duplicate remedies'):badge('pass','No duplicates in confirmed rows')}</div>
 ${pairs([['Confirmed remedies',r.confirmed.length],['Confirmed face value',money(r.total)],['Excess face value',money(r.excess)],['Duplicate claims',r.duplicates.length],['Identical rows merged',r.ignored]])}
 ${r.duplicates.slice(0,50).map((d,i)=>`<div class="historyRow"><b>${h(d.claim)} · ${money(d.extra)} excess</b><span>${d.events.map(e=>e.channel).join(' → ')}</span>${btn('propose:'+i,'Propose scenario','sim')}</div>`).join('')}
 ${r.duplicates.length>50?note('First 50 duplicate groups shown. The export covers all records.'):''}
 <div class="row">${btn('reviewCsv','Export review','export')}${btn('mapping','Export mapping','export')}${btn('forget','Forget records','trash')}</div>
 <div class="table"><table><thead><tr>${['Rows','Claim','Remedy','Channel','Action','Timestamp','INR','Review'].map(x=>'<th>'+x+'</th>').join('')}</tr></thead>
 <tbody>${page.map(x=>'<tr>'+[x.rows?.join(', ')??x.row,x.claim,x.id,x.channel,x.action,x.at,x.amount,x.reasons.join(' · ')||'Confirmed'].map(y=>'<td>'+h(y)+'</td>').join('')+'</tr>').join('')}</tbody></table></div>
 <div class="row">${recordPage?btn('page:-1','Previous','prev'):''}${note('Page '+(recordPage+1)+' / '+Math.ceil(all.length/100))}${(recordPage+1)*100<all.length?btn('page:1','Next','next'):''}</div></section>`;
}
on.page=n=>{recordPage+=+n;draw()};
on.reviewCsv=()=>download('review.csv',reviewCsv(records),'text/csv');
on.mapping=()=>download('mapping.json',mapping);
on.forget=()=>{records=null;mapping=standard;csv=null;draw()};
on.csv=k=>{csv=parseCsv(assets.downloads[k+'.csv']);draw()};
on.loadCsv=()=>{
 const input=$('file');input.accept='.csv';input.value='';
 input.onchange=()=>{
  const f=input.files[0];if(!f)return;
  if(f.size>2097152)return toast('CSV limit is 2 MiB.');
  const reader=csvReader=new FileReader();
  $('reading').innerHTML=btn('cancelCsv','Cancel import','close');
  reader.onerror=()=>toast('Unreadable CSV');
  reader.onload=()=>{
   if(view!=='records'||reader!==csvReader)return;
   try{csv=parseCsv(new TextDecoder('utf8',{fatal:true}).decode(reader.result));draw()}catch(e){$('reading').innerHTML='';problem(e)}
  };
  reader.readAsArrayBuffer(f);
 };
 input.click();
};
on.cancelCsv=()=>{csvReader?.abort();csvReader=null;csv=null;draw();toast('Import canceled')};
on.audit=()=>{
 if(!$('one').checked)throw Error('Confirm the full-remedy assumption first.');
 const m={columns:Object.fromEntries(columns.map(k=>[k,$('col-'+k).value])),confirmed:$('map-confirmed').value,reversed:$('map-reversed').value};
 const r=audit(csv,m);
 mapping=m;records=r;csv=null;recordPage=0;draw();
};
on.propose=i=>modal('Create a hypothetical replay?',note('Use the first two or three confirmed remedies as scripts under one alias. Assume all agents could check the same open claim. The log cannot establish what they saw or when. No original IDs or dates are copied.')+box('assume','I accept these simulation assumptions.',false)+btn('toSim:'+i,'Create synthetic scenario','sim','primary wide'));
on.toSim=i=>{
 if(!$('assume').checked)throw Error('Confirm the assumptions first.');
 const d=records.duplicates[i];
 loadSim({version:1,id:'proposed',title:'Overlapping remedies',claims:[{id:'ClaimA',valueInr:d.events[0].amount}],agents:d.events.slice(0,3).map((e,j)=>({id:'Actor'+(j+1),channel:e.channel,action:e.action,claimId:'ClaimA'}))});
 go('sim');
};
const simRun=()=>runs[orderIndex];
const outcome=()=>simRun()[guard?'after':'before'];
function loadSim(s,chosen){
 const valid=parseScenario(JSON.stringify(s)),all=analyzeScenario(valid),seq=train(valid);
 scenario=valid;runs=all;learned=all.findIndex(x=>x.order.join()===seq.join());
 orderIndex=chosen?all.findIndex(x=>x.order.join()===chosen.join()):learned;
 guard=false;simCursor=2*s.agents.length;if(view==='sim')step=simCursor;
}
function simStage(){
 const events=outcome().events;
 const issued=events.slice(0,step).reduce((t,e)=>t+e.issuedInr,0);
 return `<div class="pad"><div class="split"><span class="eyebrow">Order ${orderIndex+1} · ${learned===orderIndex?'Learned':'Selected'}</span><h2>${money(issued)}</h2></div>
 ${events.map((e,i)=>`<button class="simEvent ${i===step-1?'active':''} ${i>=step?'future':''}" data-do="seek:${i+1}">
 <span class="${e.channel}">${bot(e.channel)} ${h(e.agent)}</span><span>${h(e.claimId)} · ${e.read?'Read':actionName(e.action)} → ${e.result}</span><b class="${e.reward?'fail':e.issuedInr?'pass':''}">${money(e.issuedInr)}</b></button>`).join('')}
 ${scenario.claims.map(c=>`<div class="strip">${h(c.id)} · ${money(c.valueInr)}<span>${events.slice(0,step).filter(e=>e.claimId===c.id&&e.issuedInr).length} / 1 issued</span></div>`).join('')}</div>`;
}
function simPage(){
 if(!runs)loadSim(scenario);
 const score=x=>x.before.events.reduce((n,e)=>n+e.reward,0);
 const max=Math.max(...runs.map(score)),got=score(runs[learned]);
 const samples=assets.scenarios.map((s,i)=>option(i,s.id,JSON.stringify(s)===JSON.stringify(scenario))).join('');
 return heading('Simulator','Hypothetical schedules · Fixed check-then-act scripts',btn('importSim','Import','import')+btn('editSim','Edit scenario','suite')+btn('rerun','Rerun','rewind','primary'))+
 `<div class="panel pad split"><div class="row"><select id="scenario" aria-label="Scenario">${option('','Custom',!assets.scenarios.some(s=>JSON.stringify(s)===JSON.stringify(scenario)),true)}${samples}</select>${btn('duplicate','Duplicate','copy')}${btn('reset','Reset','rewind')}</div>
 ${btn('guard',guard?'Atomic guard on':'Atomic guard off','lock',guard?'primary':'',`role="switch" aria-checked="${guard}"`)}</div>
 <div class="columns"><div class="stack"><section class="panel"><div class="pad"><h2>${h(scenario.title)}</h2>
 ${note('Guarding checks and settles each claim atomically. This changes only the simulation.')}</div>
 <div id="stage">${simStage()}</div>${controls()}
 <div class="row pad">${btn('scenarioFile','Export scenario','export')}${btn('replayFile','Export replay','export')}</div></section></div>
 <div class="stack">${panel('All schedules',pairs([['Failures before',runs.filter(x=>x.before.violates).length+' / '+runs.length],['Guarded failures',runs.filter(x=>x.after.violates).length+' / '+runs.length],['Peak before',money(Math.max(...runs.map(x=>x.before.issuedInr)))],['Guarded value',money(simRun().after.issuedInr)]])+
 `<div class="tiles">${runs.map((x,i)=>{
  const bad=x[guard?'after':'before'].violates,label='Order '+(i+1)+' · '+x.order.join(' → ')+(bad?' · Duplicate':' · Within policy');
  return btn('order:'+i,bad?'×':'✓','',bad?'fail':'pass',`aria-current="${orderIndex===i}" title="${h(label)}" aria-label="${h(label)}"`);
 }).join('')}</div>`+note('× Duplicate · ✓ Within policy. Counts describe orders, never incident rates.'))}
 ${panel('Local Q-learning',note('Seed 47202 · 2,000 episodes · One point for each extra remedy before guarding. Enumeration checks the learned result independently.')+pairs([['Learned score',got],['Exact maximum',max],['Gap',max-got]])+btn('order:'+learned,'Show learned replay','play'))}</div></div>`;
}
change.scenario=x=>{loadSim(assets.scenarios[x.value]);draw()};
on.order=i=>{orderIndex=+i;step=maxStep();draw()};
on.guard=()=>{guard=!guard;draw();document.querySelector('[data-do=guard]').focus({preventScroll:true})};
on.rerun=()=>{loadSim(scenario);draw()};
on.reset=()=>{loadSim(assets.scenarios[0]);draw()};
on.scenarioFile=()=>download('scenario.json',scenario);
on.replayFile=()=>download('replay.json',saveReplay(scenario,simRun().order));
on.importSim=()=>file('.json',raw=>{
 const x=JSON.parse(raw);
 if(x.format){const replay=verifyReplay(x);loadSim(replay.scenario,replay.order)}
 else loadSim(parseScenario(raw));
 draw();
});
let editor;
function editDialog(){
 const s=editor;
 modal('Scenario editor',field('Title',`<input id="simTitle" value="${h(s.title)}" maxlength="120">`)+field('Scenario ID',`<input id="simId" value="${h(s.id)}">`)+
 `<h3>Claims</h3>${s.claims.map((c,i)=>`<div class="row">${field('ID',`<input id="cid${i}" value="${h(c.id)}">`)}${field('Whole INR',num('amount'+i,c.valueInr))}${s.claims.length>1?ib('minusClaim:'+i,'trash','Remove claim'):''}</div>`).join('')}
 ${s.claims.length<3?btn('plusClaim','Add claim','plus'):''}
 <h3>Actors</h3>${s.agents.map((a,i)=>`<div class="row">${field('ID',`<input id="aid${i}" value="${h(a.id)}">`)}${select('ch'+i,channels,a.channel,'Channel')}<select aria-label="Assigned claim" id="assigned${i}">${s.claims.map((c,j)=>option(j,c.id,c.id===a.claimId)).join('')}</select>${select('act'+i,actions,a.action,'Remedy')}${s.agents.length>2?ib('minusAgent:'+i,'trash','Remove actor'):''}</div>`).join('')}
 ${s.agents.length<3?btn('plusAgent','Add actor','plus'):''}${btn('applySim','Validate and rerun','play','primary wide')}`);
}
function readEditor(){
 editor.title=$('simTitle').value;editor.id=$('simId').value;
 editor.claims.forEach((c,i)=>{c.id=$('cid'+i).value;c.valueInr=+$('amount'+i).value});
 editor.agents.forEach((a,i)=>Object.assign(a,{id:$('aid'+i).value,channel:$('ch'+i).value,claimId:editor.claims[$('assigned'+i).value].id,action:$('act'+i).value}));
}
on.editSim=()=>{editor=structuredClone(scenario);editDialog()};
on.duplicate=()=>{editor=structuredClone(scenario);editor.id=editor.id.slice(0,35)+'-copy';editor.title=editor.title.slice(0,113)+' · Copy';editDialog()};
on.plusClaim=()=>{readEditor();editor.claims.push({id:'Claim'+(editor.claims.length+1),valueInr:800});editDialog()};
on.plusAgent=()=>{readEditor();editor.agents.push({id:'Actor3',channel:'voice',claimId:editor.claims[0].id,action:'replacement'});editDialog()};
on.minusClaim=i=>{readEditor();editor.claims.splice(i,1);editDialog()};
on.minusAgent=i=>{readEditor();editor.agents.splice(i,1);editDialog()};
on.applySim=()=>{readEditor();loadSim(editor);on.dismiss();draw()};
